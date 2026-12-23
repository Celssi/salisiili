import type { Workout } from '@/types';

function isoDate(value: { toDate?: () => Date } | Date | undefined): string {
  if (!value) return '';
  const date =
    value instanceof Date
      ? value
      : typeof value.toDate === 'function'
        ? value.toDate()
        : null;
  return date ? date.toISOString() : '';
}

function csvEscape(value: string | number | boolean | undefined): string {
  const text = value == null ? '' : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

const CSV_HEADER = [
  'workoutId',
  'date',
  'completed',
  'durationMinutes',
  'workoutNotes',
  'exerciseId',
  'exerciseName',
  'setIndex',
  'reps',
  'weightOrSeconds',
  'setCompleted',
  'exerciseNotes',
].join(',');

/** One CSV row per set, so history can be opened in a spreadsheet. */
export function buildWorkoutHistoryCsv(workouts: Workout[]): string {
  const rows: string[] = [CSV_HEADER];
  for (const workout of workouts) {
    const date = isoDate(workout.date);
    if (workout.exercises.length === 0) {
      rows.push(
        [
          workout.id,
          date,
          workout.completed,
          workout.duration ?? '',
          workout.notes ?? '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ]
          .map(csvEscape)
          .join(',')
      );
      continue;
    }
    for (const exercise of workout.exercises) {
      const name = exercise.exercise?.name ?? exercise.exerciseId;
      if (exercise.sets.length === 0) {
        rows.push(
          [
            workout.id,
            date,
            workout.completed,
            workout.duration ?? '',
            workout.notes ?? '',
            exercise.exerciseId,
            name,
            '',
            '',
            '',
            '',
            exercise.notes ?? '',
          ]
            .map(csvEscape)
            .join(',')
        );
        continue;
      }
      exercise.sets.forEach((set, index) => {
        rows.push(
          [
            workout.id,
            date,
            workout.completed,
            workout.duration ?? '',
            workout.notes ?? '',
            exercise.exerciseId,
            name,
            index + 1,
            set.reps,
            set.weight,
            set.completed,
            exercise.notes ?? '',
          ]
            .map(csvEscape)
            .join(',')
        );
      });
    }
  }
  return `${rows.join('\n')}\n`;
}

export function buildWorkoutHistoryJson(
  workouts: Workout[],
  exportedAt: Date = new Date()
): string {
  const payload = {
    exportedAt: exportedAt.toISOString(),
    workouts: workouts.map(workout => ({
      id: workout.id,
      date: isoDate(workout.date),
      completed: workout.completed,
      duration: workout.duration ?? null,
      notes: workout.notes ?? null,
      templateId: workout.templateId ?? null,
      exercises: workout.exercises.map(exercise => ({
        exerciseId: exercise.exerciseId,
        name: exercise.exercise?.name ?? exercise.exerciseId,
        targetWeight: exercise.targetWeight,
        notes: exercise.notes ?? null,
        sets: exercise.sets.map(set => ({
          reps: set.reps,
          weight: set.weight,
          restTime: set.restTime ?? null,
          completed: set.completed,
        })),
      })),
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}
