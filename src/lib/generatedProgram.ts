import { DEFAULT_EXERCISES } from '@/types';
import type {
  ExerciseSuggestionsResponse,
  GeneratedWorkoutProgram,
  WeeklyCheckInAIResponse,
  WeeklyCheckInExerciseChange,
  WeeklyCheckInSetRepAdjustment,
  WeeklyCheckInWeightAdjustment,
} from '@/types/ai';

const KNOWN_EXERCISE_IDS = new Set(
  DEFAULT_EXERCISES.map(exercise => exercise.id)
);

const MAX_SETS = 10;
const MAX_REPS = 50;
const MAX_WEIGHT = 500;
const MAX_REST_SECONDS = 600;

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function asTrimmedString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

/**
 * Drops unknown exercise IDs, clamps sets/reps/weights, and rejects a program
 * that has no remaining templates. Returns null when the payload is unusable.
 */
export function sanitizeGeneratedProgram(
  raw: unknown
): GeneratedWorkoutProgram | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.templates)) return null;

  const templates = data.templates.flatMap(template => {
    if (!template || typeof template !== 'object') return [];
    const row = template as Record<string, unknown>;
    if (!Array.isArray(row.exercises)) return [];
    const exercises = row.exercises.flatMap(exercise => {
      if (!exercise || typeof exercise !== 'object') return [];
      const item = exercise as Record<string, unknown>;
      const exerciseId =
        typeof item.exerciseId === 'string' ? item.exerciseId.trim() : '';
      if (!exerciseId || !KNOWN_EXERCISE_IDS.has(exerciseId)) return [];
      return [
        {
          exerciseId,
          targetSets: clampInt(item.targetSets, 1, MAX_SETS, 3),
          targetReps: clampInt(item.targetReps, 1, MAX_REPS, 10),
          targetWeight: clampInt(item.targetWeight, 0, MAX_WEIGHT, 0),
        },
      ];
    });
    if (exercises.length === 0) return [];
    return [
      {
        name: asTrimmedString(row.name, 'Harjoitus'),
        exercises,
        restTime: clampInt(row.restTime, 15, MAX_REST_SECONDS, 90),
      },
    ];
  });

  if (templates.length === 0) return null;

  return {
    programName: asTrimmedString(data.programName, 'Treeniohjelma'),
    description: asTrimmedString(data.description, ''),
    weeklyFrequency: clampInt(data.weeklyFrequency, 1, 7, templates.length),
    templates,
    progressionPlan: asTrimmedString(data.progressionPlan, ''),
    notes: asTrimmedString(data.notes, ''),
  };
}

export function clampRecommendedWeight(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_WEIGHT) return null;
  return Math.round(n * 2) / 2;
}

export function clampRecommendedSets(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 1 || rounded > MAX_SETS) return null;
  return rounded;
}

export function clampRecommendedReps(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 1 || rounded > MAX_REPS) return null;
  return rounded;
}

export function isKnownExerciseId(id: unknown): id is string {
  return typeof id === 'string' && KNOWN_EXERCISE_IDS.has(id);
}

export function sanitizeWeeklyCheckIn(
  raw: WeeklyCheckInAIResponse
): WeeklyCheckInAIResponse {
  const rec = raw.recommendations;
  if (!rec) return { shouldUpdateProgram: Boolean(raw.shouldUpdateProgram) };

  const weightAdjustments = (rec.weightAdjustments ?? []).flatMap(item => {
    if (!isKnownExerciseId(item.exerciseId)) return [];
    const recommendedWeight = clampRecommendedWeight(item.recommendedWeight);
    if (recommendedWeight === null) return [];
    const currentWeight = clampRecommendedWeight(item.currentWeight) ?? 0;
    return [
      {
        exerciseId: item.exerciseId,
        currentWeight,
        recommendedWeight,
        reason: typeof item.reason === 'string' ? item.reason : '',
      } satisfies WeeklyCheckInWeightAdjustment,
    ];
  });

  const setRepAdjustments = (rec.setRepAdjustments ?? []).flatMap(item => {
    if (!isKnownExerciseId(item.exerciseId)) return [];
    const recommendedSets = clampRecommendedSets(item.recommendedSets);
    const recommendedReps = clampRecommendedReps(item.recommendedReps);
    if (recommendedSets === null || recommendedReps === null) return [];
    return [
      {
        exerciseId: item.exerciseId,
        currentSets: clampRecommendedSets(item.currentSets) ?? recommendedSets,
        recommendedSets,
        currentReps: clampRecommendedReps(item.currentReps) ?? recommendedReps,
        recommendedReps,
        reason: typeof item.reason === 'string' ? item.reason : '',
      } satisfies WeeklyCheckInSetRepAdjustment,
    ];
  });

  const exerciseChanges = (rec.exerciseChanges ?? []).flatMap(item => {
    if (!isKnownExerciseId(item.exerciseId) && item.action !== 'add') return [];
    if (item.action === 'add' || item.action === 'replace') {
      if (!isKnownExerciseId(item.newExerciseId)) return [];
    }
    if (
      item.action !== 'add' &&
      item.action !== 'remove' &&
      item.action !== 'replace'
    ) {
      return [];
    }
    return [
      {
        action: item.action,
        exerciseId: item.exerciseId,
        newExerciseId: item.newExerciseId,
        reason: typeof item.reason === 'string' ? item.reason : '',
      } satisfies WeeklyCheckInExerciseChange,
    ];
  });

  return {
    shouldUpdateProgram: Boolean(raw.shouldUpdateProgram),
    recommendations: {
      weightAdjustments,
      setRepAdjustments,
      exerciseChanges,
      motivationalMessage:
        typeof rec.motivationalMessage === 'string'
          ? rec.motivationalMessage
          : undefined,
      nextWeekFocus:
        typeof rec.nextWeekFocus === 'string' ? rec.nextWeekFocus : undefined,
    },
  };
}

export function sanitizeExerciseSuggestions(
  raw: ExerciseSuggestionsResponse,
  originalId: string
): ExerciseSuggestionsResponse {
  const suggestions = (raw.suggestions ?? []).flatMap(item => {
    if (!isKnownExerciseId(item.exerciseId) || item.exerciseId === originalId) {
      return [];
    }
    return [
      {
        ...item,
        name: typeof item.name === 'string' ? item.name : item.exerciseId,
        reason: typeof item.reason === 'string' ? item.reason : '',
      },
    ];
  });
  return { ...raw, suggestions };
}
