/**
 * Pure helpers that rebuild data derived from workouts (exercise_stats and
 * program template target weights) from the workout history. Used when a
 * workout is deleted so its sets no longer leak into "Viimeisin paino",
 * new-set prefill or the program templates ("mallit").
 */
import type { ExerciseSet, Workout } from '@/types';

type Millis = { toMillis: () => number };

export interface RecomputedExerciseStats {
  maxWeight: number;
  lastWeight: number;
  totalSets: number;
  totalReps: number;
  /** Time of the most recent completed set (completedAt, else workout date). */
  lastSetMillis: number;
}

const setTime = (set: ExerciseSet, workout: Workout): number =>
  (set.completedAt as Millis | undefined)?.toMillis?.() ??
  (workout.date as Millis | undefined)?.toMillis?.() ??
  0;

/** Stats for one exercise from all completed sets in `workouts`; null if none. */
export function computeExerciseStatsFromWorkouts(
  workouts: Workout[],
  exerciseId: string
): RecomputedExerciseStats | null {
  let result: RecomputedExerciseStats | null = null;
  for (const workout of workouts) {
    for (const exercise of workout.exercises ?? []) {
      if (exercise.exerciseId !== exerciseId) continue;
      for (const set of exercise.sets ?? []) {
        if (!set.completed) continue;
        const t = setTime(set, workout);
        if (!result) {
          result = {
            maxWeight: set.weight,
            lastWeight: set.weight,
            totalSets: 1,
            totalReps: set.reps || 0,
            lastSetMillis: t,
          };
          continue;
        }
        result.maxWeight = Math.max(result.maxWeight, set.weight);
        result.totalSets += 1;
        result.totalReps += set.reps || 0;
        if (t >= result.lastSetMillis) {
          result.lastSetMillis = t;
          result.lastWeight = set.weight;
        }
      }
    }
  }
  return result;
}

/** Heaviest completed set of an exercise in one workout (0 if none). */
export function optimalWeightInWorkout(
  workout: Workout,
  exerciseId: string
): number {
  const weights = (workout.exercises ?? [])
    .filter(ex => ex.exerciseId === exerciseId)
    .flatMap(ex => ex.sets ?? [])
    .filter(set => set.completed)
    .map(set => set.weight);
  return weights.length ? Math.max(...weights) : 0;
}

const workoutMillis = (w: Workout) =>
  (w.date as Millis | undefined)?.toMillis?.() ?? 0;

/**
 * Template target weight to restore after `deleted` is removed, or null to
 * leave it. Only reverts when the deleted (completed) workout was the most
 * recent one for the exercise and the template still holds exactly the weight
 * it would have written; the replacement is the heaviest completed set of the
 * latest remaining completed workout with that exercise.
 */
export function revertedTemplateWeight(
  currentTarget: number | undefined,
  deleted: Workout,
  remaining: Workout[],
  exerciseId: string
): number | null {
  if (!deleted.completed) return null;
  const deletedOptimal = optimalWeightInWorkout(deleted, exerciseId);
  if (deletedOptimal <= 0 || (currentTarget ?? 0) !== deletedOptimal) {
    return null;
  }
  const candidates = remaining
    .filter(w => w.completed && w.id !== deleted.id)
    .map(w => ({ w, weight: optimalWeightInWorkout(w, exerciseId) }))
    .filter(c => c.weight > 0)
    .sort((a, b) => workoutMillis(b.w) - workoutMillis(a.w));
  const latest = candidates[0];
  if (!latest) return null;
  if (workoutMillis(latest.w) > workoutMillis(deleted)) return null;
  return latest.weight !== deletedOptimal ? latest.weight : null;
}

/** Exercise ids in a workout that have at least one completed set. */
export function exercisesWithCompletedSets(workout: Workout): string[] {
  const ids = new Set<string>();
  for (const ex of workout.exercises ?? []) {
    if ((ex.sets ?? []).some(s => s.completed)) ids.add(ex.exerciseId);
  }
  return [...ids];
}
