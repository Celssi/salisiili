export type AppLocale = 'fi' | 'en' | 'sv';

export const DEFAULT_LOCALE: AppLocale = 'fi';

export const exerciseMeasurementMessages = {
  fi: {
    targetWeightLabel: 'Tavoitepaino',
    targetLabel: 'Tavoite',
    repsLabel: 'Toistot',
    weightLabel: 'Paino',
    timeLabel: 'Aika',
    setsLabel: 'Sarjat',
    unitKg: 'kg',
    unitSeconds: 's',
    repsUnit: 'toistoa',
    weightAria: 'Paino kiloina',
    timeAria: 'Aika sekunteina',
    repsAria: 'Toistot',
  },
  en: {
    targetWeightLabel: 'Target weight',
    targetLabel: 'Target',
    repsLabel: 'Reps',
    weightLabel: 'Weight',
    timeLabel: 'Time',
    setsLabel: 'Sets',
    unitKg: 'kg',
    unitSeconds: 's',
    repsUnit: 'reps',
    weightAria: 'Weight in kilograms',
    timeAria: 'Duration in seconds',
    repsAria: 'Reps',
  },
  sv: {
    targetWeightLabel: 'Målvikt',
    targetLabel: 'Mål',
    repsLabel: 'Reps',
    weightLabel: 'Vikt',
    timeLabel: 'Tid',
    setsLabel: 'Set',
    unitKg: 'kg',
    unitSeconds: 's',
    repsUnit: 'reps',
    weightAria: 'Vikt i kilogram',
    timeAria: 'Tid i sekunder',
    repsAria: 'Reps',
  },
} as const;

export type ExerciseMeasurementMessageKey =
  keyof typeof exerciseMeasurementMessages.fi;

export function translateExerciseMeasurement(
  key: ExerciseMeasurementMessageKey,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  return exerciseMeasurementMessages[locale][key];
}
