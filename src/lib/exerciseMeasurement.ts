import type { ExerciseMeasurementType } from '@/types';
import {
  DEFAULT_LOCALE,
  translateExerciseMeasurement,
  type AppLocale,
} from '@/lib/i18n/exerciseMeasurement';

export type { ExerciseMeasurementType };

export type ExerciseMeasurementSource = {
  id?: string;
  name?: string;
  measurementType?: ExerciseMeasurementType;
};

export const DEFAULT_WEIGHT_KG = 20;
export const DEFAULT_DURATION_SECONDS = 45;
export const DEFAULT_DURATION_REPS = 1;

const DURATION_EXERCISE_IDS = new Set(['lankku', 'sivulankku']);

const DURATION_NAME_KEYWORDS = [
  'lankku',
  'plank',
  'wall sit',
  'wall-sit',
  'wallsit',
  'seinäistunta',
  'seinaistunta',
  'seinäkyykky',
  'seinakyykky',
  'dead hang',
  'dead-hang',
  'deadhang',
  'riippuminen',
  'hollow hold',
  'hollow-hold',
  'hollow body',
  'ontto pito',
  'l-sit',
  'l sit',
];

export function getExerciseMeasurementType(
  exercise: ExerciseMeasurementSource | null | undefined
): ExerciseMeasurementType {
  if (exercise?.measurementType) {
    return exercise.measurementType;
  }

  const id = exercise?.id?.toLowerCase() ?? '';
  if (DURATION_EXERCISE_IDS.has(id) || idIncludesDurationKeyword(id)) {
    return 'duration';
  }

  const name = exercise?.name?.toLowerCase() ?? '';
  if (name && DURATION_NAME_KEYWORDS.some(keyword => name.includes(keyword))) {
    return 'duration';
  }

  return 'weight';
}

function idIncludesDurationKeyword(id: string): boolean {
  if (!id) return false;
  const normalized = id.replace(/[_-]+/g, ' ');
  return DURATION_NAME_KEYWORDS.some(
    keyword => id.includes(keyword) || normalized.includes(keyword)
  );
}

export function showsRepsField(type: ExerciseMeasurementType): boolean {
  return type !== 'duration';
}

export function showsWeightField(type: ExerciseMeasurementType): boolean {
  return type === 'weight';
}

export function showsDurationField(type: ExerciseMeasurementType): boolean {
  return type === 'duration';
}

export function defaultLoadForType(type: ExerciseMeasurementType): number {
  switch (type) {
    case 'duration':
      return DEFAULT_DURATION_SECONDS;
    case 'reps':
      return 0;
    case 'weight':
    default:
      return DEFAULT_WEIGHT_KG;
  }
}

export function defaultRepsForType(
  type: ExerciseMeasurementType,
  fallback = 10
): number {
  return type === 'duration' ? DEFAULT_DURATION_REPS : fallback;
}

export function resolvePreferredLoad(
  exercise: ExerciseMeasurementSource | null | undefined,
  candidates: Array<number | null | undefined> = []
): number {
  for (const candidate of candidates) {
    if (candidate != null && candidate > 0) {
      return candidate;
    }
  }
  return defaultLoadForType(getExerciseMeasurementType(exercise));
}

export function createTemplateExerciseDefaults(
  exerciseId: string,
  overrides?: {
    targetSets?: number;
    targetReps?: number;
    targetWeight?: number;
  }
) {
  const type = getExerciseMeasurementType({ id: exerciseId });

  return {
    exerciseId,
    targetSets: overrides?.targetSets ?? 3,
    targetReps: overrides?.targetReps ?? defaultRepsForType(type),
    targetWeight: overrides?.targetWeight ?? defaultLoadForType(type),
  };
}

export function formatTargetLine(
  value: number,
  type: ExerciseMeasurementType,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  const t = (key: Parameters<typeof translateExerciseMeasurement>[0]) =>
    translateExerciseMeasurement(key, locale);

  switch (type) {
    case 'duration':
      return `${t('targetLabel')}: ${value} ${t('unitSeconds')}`;
    case 'reps':
      return `${t('targetLabel')}: ${value} ${t('repsUnit')}`;
    case 'weight':
    default:
      return `${t('targetWeightLabel')}: ${value} ${t('unitKg')}`;
  }
}

export function formatCompletedSet(
  reps: number,
  load: number,
  type: ExerciseMeasurementType,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  const t = (key: Parameters<typeof translateExerciseMeasurement>[0]) =>
    translateExerciseMeasurement(key, locale);

  switch (type) {
    case 'duration':
      return `${load} ${t('unitSeconds')}`;
    case 'reps':
      return `${reps} ${t('repsUnit')}`;
    case 'weight':
    default:
      return `${reps} × ${load}${t('unitKg')}`;
  }
}

export function formatLoadValue(
  load: number,
  type: ExerciseMeasurementType,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  const unit = translateExerciseMeasurement(
    type === 'duration' ? 'unitSeconds' : 'unitKg',
    locale
  );
  return type === 'duration' ? `${load} ${unit}` : `${load} ${unit}`;
}

export function normalizeGeneratedExercise<
  T extends {
    exerciseId: string;
    targetReps?: number;
    targetWeight?: number;
  },
>(exercise: T): T {
  const type = getExerciseMeasurementType({ id: exercise.exerciseId });
  if (type !== 'duration') {
    return exercise;
  }

  return {
    ...exercise,
    targetReps: DEFAULT_DURATION_REPS,
    targetWeight:
      exercise.targetWeight && exercise.targetWeight > 0
        ? exercise.targetWeight
        : DEFAULT_DURATION_SECONDS,
  };
}

export function normalizeGeneratedProgram<
  T extends {
    templates?: Array<{
      exercises?: Array<{
        exerciseId: string;
        targetReps?: number;
        targetWeight?: number;
      }>;
    }>;
  },
>(program: T): T {
  if (!program.templates) {
    return program;
  }

  return {
    ...program,
    templates: program.templates.map(template => ({
      ...template,
      exercises: (template.exercises ?? []).map(normalizeGeneratedExercise),
    })),
  };
}
