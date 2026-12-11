/**
 * Gym-friendly game elements, computed from the workout history:
 * a weekly goal with a week chain (rest days and pause weeks never break it),
 * personal records by actual weight and reps, small progression targets per
 * exercise, lifted tonnage as fun comparisons, and a muscle balance badge.
 */
import { getExerciseMeasurementType } from './exerciseMeasurement';
import { pluralFi } from './finnishPlural';
import type { ExerciseMeasurementType, Workout } from '@/types';

type Millis = { toMillis: () => number };

export const workoutMillis = (workout: Pick<Workout, 'date'>): number =>
  (workout.date as Millis | undefined)?.toMillis?.() ?? 0;

const pad = (value: number) => String(value).padStart(2, '0');

/** Monday of the week as YYYY-MM-DD, in local time. */
export function weekKey(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}

function previousWeekKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, (day ?? 1) - 7);
  return weekKey(date);
}

const completed = (workouts: Workout[]) => workouts.filter(w => w.completed);

// ----- Weekly goal and week chain -----

export type WeekChain = {
  thisWeek: number;
  goal: number;
  met: boolean;
  /** Weeks in a row on goal; pause weeks are skipped, not counted. */
  chain: number;
  paused: boolean;
};

export function weekChain(
  workouts: Workout[],
  now: Date,
  goal: number,
  pausedWeeks: string[]
): WeekChain {
  const counts = new Map<string, number>();
  for (const workout of completed(workouts)) {
    const key = weekKey(new Date(workoutMillis(workout)));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const paused = new Set(pausedWeeks);
  const current = weekKey(now);
  const thisWeek = counts.get(current) ?? 0;
  let chain = thisWeek >= goal ? 1 : 0;
  let key = previousWeekKey(current);
  // A year back is plenty and keeps the loop bounded.
  for (let guard = 0; guard < 53; guard++) {
    if (paused.has(key)) {
      key = previousWeekKey(key);
      continue;
    }
    if ((counts.get(key) ?? 0) < goal) break;
    chain++;
    key = previousWeekKey(key);
  }
  return {
    thisWeek,
    goal,
    met: thisWeek >= goal,
    chain,
    paused: paused.has(current),
  };
}

// ----- Records -----

/** The actual result of a set: kilos or seconds in `weight`, and reps. */
export type SetResult = { weight: number; reps: number };

const resultOf = (set: { weight: number; reps: number }): SetResult => ({
  weight: set.weight || 0,
  reps: set.reps || 0,
});

/** A set without a result (no load, hold or reps) is not counted. */
function hasResult(result: SetResult, type: ExerciseMeasurementType): boolean {
  if (type === 'reps') return result.reps > 0;
  return result.weight > 0;
}

/**
 * Whether a set beats the best so far, using actual numbers only:
 * heavier wins for weights and more reps at the same weight also counts,
 * longer wins for holds, and more reps wins for bodyweight exercises.
 */
export function beatsResult(
  result: SetResult,
  best: SetResult,
  type: ExerciseMeasurementType
): boolean {
  if (type === 'duration') return result.weight > best.weight;
  if (type === 'reps') return result.reps > best.reps;
  if (result.weight !== best.weight) return result.weight > best.weight;
  return result.reps > best.reps;
}

export type RecordEvent = {
  exerciseId: string;
  exerciseName: string;
  type: ExerciseMeasurementType;
  millis: number;
  result: SetResult;
  previous: SetResult;
};

/**
 * Every time a set beat the previous best of its exercise, oldest first.
 * The very first set of an exercise sets the baseline and is not a record.
 */
export function recordEvents(workouts: Workout[]): RecordEvent[] {
  const ordered = completed(workouts).sort(
    (left, right) => workoutMillis(left) - workoutMillis(right)
  );
  const best = new Map<string, SetResult>();
  const events: RecordEvent[] = [];
  for (const workout of ordered) {
    for (const exercise of workout.exercises ?? []) {
      const type = getExerciseMeasurementType(exercise.exercise);
      for (const set of exercise.sets ?? []) {
        if (!set.completed) continue;
        const result = resultOf(set);
        if (!hasResult(result, type)) continue;
        const previous = best.get(exercise.exerciseId);
        if (previous === undefined) {
          best.set(exercise.exerciseId, result);
          continue;
        }
        if (beatsResult(result, previous, type)) {
          events.push({
            exerciseId: exercise.exerciseId,
            exerciseName: exercise.exercise?.name ?? exercise.exerciseId,
            type,
            millis: workoutMillis(workout),
            result,
            previous,
          });
          best.set(exercise.exerciseId, result);
        }
      }
    }
  }
  return events;
}

/** Best actual result per exercise over the given workouts. */
export function bestResults(workouts: Workout[]): Map<string, SetResult> {
  const best = new Map<string, SetResult>();
  for (const workout of completed(workouts)) {
    for (const exercise of workout.exercises ?? []) {
      const type = getExerciseMeasurementType(exercise.exercise);
      for (const set of exercise.sets ?? []) {
        if (!set.completed) continue;
        const result = resultOf(set);
        if (!hasResult(result, type)) continue;
        const current = best.get(exercise.exerciseId);
        if (!current || beatsResult(result, current, type)) {
          best.set(exercise.exerciseId, result);
        }
      }
    }
  }
  return best;
}

// ----- Progression targets -----

export type LastSession = {
  millis: number;
  sets: { reps: number; weight: number }[];
};

/** Completed sets of an exercise in its most recent finished workout. */
export function lastSession(
  workouts: Workout[],
  exerciseId: string,
  excludeWorkoutId?: string
): LastSession | null {
  let latest: LastSession | null = null;
  for (const workout of completed(workouts)) {
    if (workout.id === excludeWorkoutId) continue;
    const sets = (workout.exercises ?? [])
      .filter(exercise => exercise.exerciseId === exerciseId)
      .flatMap(exercise => exercise.sets ?? [])
      .filter(set => set.completed)
      .map(set => ({ reps: set.reps || 0, weight: set.weight }));
    if (sets.length === 0) continue;
    const millis = workoutMillis(workout);
    if (!latest || millis > latest.millis) latest = { millis, sets };
  }
  return latest;
}

export type SetTarget = { reps: number; weight: number };

/** Reps at which a weight is considered mastered and the load goes up. */
export const TOP_OF_RANGE = 12;

/**
 * Double progression: add a rep each time; once every set reaches the top
 * of the range, add weight and start again from eight reps.
 */
export function progressionTarget(
  last: LastSession,
  type: ExerciseMeasurementType
): SetTarget {
  const weight = Math.max(...last.sets.map(set => set.weight));
  const working = last.sets.filter(set => set.weight === weight);
  const fewestReps = Math.min(...working.map(set => set.reps));
  if (type === 'duration') return { reps: fewestReps, weight: weight + 5 };
  if (type === 'reps') return { reps: fewestReps + 1, weight };
  if (fewestReps >= TOP_OF_RANGE) {
    const step = weight < 20 ? 1 : 2.5;
    return { reps: 8, weight: weight + step };
  }
  return { reps: fewestReps + 1, weight };
}

export function meetsTarget(
  set: { reps: number; weight: number },
  target: SetTarget,
  type: ExerciseMeasurementType
): boolean {
  if (type === 'duration') return set.weight >= target.weight;
  if (type === 'reps') return set.reps >= target.reps;
  if (set.weight > target.weight) return true;
  return set.weight === target.weight && set.reps >= target.reps;
}

// ----- Tonnage -----

/** Kilograms lifted (weight × reps) in weight exercises since `sinceMillis`. */
export function tonnage(workouts: Workout[], sinceMillis: number): number {
  let total = 0;
  for (const workout of completed(workouts)) {
    if (workoutMillis(workout) < sinceMillis) continue;
    for (const exercise of workout.exercises ?? []) {
      if (getExerciseMeasurementType(exercise.exercise) !== 'weight') continue;
      for (const set of exercise.sets ?? []) {
        if (set.completed) total += set.weight * (set.reps || 0);
      }
    }
  }
  return Math.round(total);
}

type Comparison = { kg: number; emoji: string; one: string; many: string };

const COMPARISONS: Comparison[] = [
  { kg: 4, emoji: '🐈', one: 'kissa', many: 'kissaa' },
  { kg: 30, emoji: '🐕', one: 'koira', many: 'koiraa' },
  { kg: 300, emoji: '🐻', one: 'karhu', many: 'karhua' },
  { kg: 600, emoji: '🐎', one: 'hevonen', many: 'hevosta' },
  { kg: 1500, emoji: '🚗', one: 'auto', many: 'autoa' },
  { kg: 6000, emoji: '🐘', one: 'norsu', many: 'norsua' },
  { kg: 12000, emoji: '🚌', one: 'linja-auto', many: 'linja-autoa' },
  { kg: 150000, emoji: '🐋', one: 'sinivalas', many: 'sinivalasta' },
];

/** "noin 3 norsua 🐘" for a tonnage, using the biggest thing that fits once. */
export function tonnageComparison(
  kg: number
): { emoji: string; text: string } | null {
  const match = [...COMPARISONS].reverse().find(item => kg >= item.kg);
  if (!match) return null;
  const count = Math.max(1, Math.round(kg / match.kg));
  return { emoji: match.emoji, text: pluralFi(count, match.one, match.many) };
}

// ----- Muscle balance -----

export type MuscleBalance = {
  trained: string[];
  missing: string[];
  balanced: boolean;
};

/**
 * Muscle groups trained this week compared with the groups the user has
 * trained over the last four weeks. Cardio is left out.
 */
export function muscleBalance(workouts: Workout[], now: Date): MuscleBalance {
  const current = weekKey(now);
  const since = now.getTime() - 28 * 24 * 60 * 60 * 1000;
  const usual = new Set<string>();
  const trained = new Set<string>();
  for (const workout of completed(workouts)) {
    const millis = workoutMillis(workout);
    if (millis < since) continue;
    const thisWeek = weekKey(new Date(millis)) === current;
    for (const exercise of workout.exercises ?? []) {
      if (!(exercise.sets ?? []).some(set => set.completed)) continue;
      for (const group of exercise.exercise?.muscle_groups ?? []) {
        if (group === 'cardio') continue;
        usual.add(group);
        if (thisWeek) trained.add(group);
      }
    }
  }
  const missing = [...usual].filter(group => !trained.has(group)).sort();
  return {
    trained: [...trained].sort(),
    missing,
    balanced: usual.size > 0 && missing.length === 0,
  };
}

// ----- In-workout helpers -----

export type RecordCheck = {
  result: SetResult;
  previous: SetResult;
  type: ExerciseMeasurementType;
};

/**
 * Whether completing this set beats the best of earlier workouts and of the
 * sets already done in this workout. Null when it does not, or when there is
 * no earlier result to beat.
 */
export function checkRecord(
  history: Workout[],
  current: Workout,
  exerciseIndex: number,
  setIndex: number
): RecordCheck | null {
  const exercise = current.exercises[exerciseIndex];
  const set = exercise?.sets[setIndex];
  if (!exercise || !set) return null;
  const type = getExerciseMeasurementType(exercise.exercise);
  const earlier = history.filter(workout => workout.id !== current.id);
  // The first time an exercise is done there is nothing to celebrate yet.
  const fromHistory = bestResults(earlier).get(exercise.exerciseId);
  if (fromHistory === undefined) return null;
  let previous = fromHistory;
  for (const [index, other] of exercise.sets.entries()) {
    if (index === setIndex || !other.completed) continue;
    const otherResult = resultOf(other);
    if (beatsResult(otherResult, previous, type)) previous = otherResult;
  }
  const result = resultOf(set);
  return beatsResult(result, previous, type)
    ? { result, previous, type }
    : null;
}

const formatKg = (value: number) => `${String(value).replace('.', ',')} kg`;

/** An actual result: "62,5 kg × 5", "45 s" or "12 toistoa". */
export function formatResult(
  result: SetResult,
  type: ExerciseMeasurementType
): string {
  if (type === 'duration') return `${result.weight} s`;
  if (type === 'reps') return pluralFi(result.reps, 'toisto', 'toistoa');
  return `${formatKg(result.weight)} × ${result.reps}`;
}

/**
 * Each set of the last session with its own result, comma-separated:
 * "80 kg × 8, 90 kg × 6, 100 kg × 4" for weights, "45 s, 40 s" for holds
 * and "8 toistoa, 6 toistoa" for reps-only exercises.
 */
export function formatSession(
  last: Pick<LastSession, 'sets'>,
  type: ExerciseMeasurementType
): string {
  if (type === 'duration') {
    return last.sets.map(set => `${set.weight} s`).join(', ');
  }
  if (type === 'reps') {
    return last.sets
      .map(set => pluralFi(set.reps, 'toisto', 'toistoa'))
      .join(', ');
  }
  return last.sets
    .map(set => `${formatKg(set.weight)} × ${set.reps}`)
    .join(', ');
}

export function formatTarget(
  target: SetTarget,
  type: ExerciseMeasurementType
): string {
  if (type === 'duration') return `${target.weight} s`;
  if (type === 'reps') return pluralFi(target.reps, 'toisto', 'toistoa');
  return `${target.reps} × ${formatKg(target.weight)}`;
}

export type ExerciseProgression = {
  type: ExerciseMeasurementType;
  lastText: string;
  targetText: string;
  target: SetTarget;
};

/** Last session and the next small step for an exercise, if it has history. */
export function progressionFor(
  history: Workout[],
  exercise: Workout['exercises'][number],
  currentWorkoutId: string
): ExerciseProgression | null {
  const last = lastSession(history, exercise.exerciseId, currentWorkoutId);
  if (!last) return null;
  const type = getExerciseMeasurementType(exercise.exercise);
  const target = progressionTarget(last, type);
  return {
    type,
    lastText: formatSession(last, type),
    targetText: formatTarget(target, type),
    target,
  };
}
