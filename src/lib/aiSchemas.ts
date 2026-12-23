/** Gemini JSON schemas for Salisiili AI calls. Keep in sync with `@/types/ai`. */

export const GENERATED_PROGRAM_SCHEMA = {
  type: 'object',
  properties: {
    programName: { type: 'string' },
    description: { type: 'string' },
    weeklyFrequency: { type: 'number' },
    templates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          restTime: { type: 'number' },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                exerciseId: { type: 'string' },
                targetSets: { type: 'number' },
                targetReps: { type: 'number' },
                targetWeight: { type: 'number' },
              },
              required: [
                'exerciseId',
                'targetSets',
                'targetReps',
                'targetWeight',
              ],
            },
          },
        },
        required: ['name', 'exercises', 'restTime'],
      },
    },
    progressionPlan: { type: 'string' },
    notes: { type: 'string' },
  },
  required: [
    'programName',
    'description',
    'weeklyFrequency',
    'templates',
    'progressionPlan',
    'notes',
  ],
} as const;

export const WEEKLY_CHECKIN_SCHEMA = {
  type: 'object',
  properties: {
    shouldUpdateProgram: { type: 'boolean' },
    recommendations: {
      type: 'object',
      properties: {
        weightAdjustments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              exerciseId: { type: 'string' },
              currentWeight: { type: 'number' },
              recommendedWeight: { type: 'number' },
              reason: { type: 'string' },
            },
            required: [
              'exerciseId',
              'currentWeight',
              'recommendedWeight',
              'reason',
            ],
          },
        },
        exerciseChanges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              action: {
                type: 'string',
                enum: ['add', 'remove', 'replace'],
              },
              exerciseId: { type: 'string' },
              newExerciseId: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['action', 'exerciseId', 'reason'],
          },
        },
        setRepAdjustments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              exerciseId: { type: 'string' },
              currentSets: { type: 'number' },
              recommendedSets: { type: 'number' },
              currentReps: { type: 'number' },
              recommendedReps: { type: 'number' },
              reason: { type: 'string' },
            },
            required: [
              'exerciseId',
              'currentSets',
              'recommendedSets',
              'currentReps',
              'recommendedReps',
              'reason',
            ],
          },
        },
        motivationalMessage: { type: 'string' },
        nextWeekFocus: { type: 'string' },
      },
    },
  },
  required: ['shouldUpdateProgram', 'recommendations'],
} as const;

export const EXERCISE_SUGGESTIONS_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          exerciseId: { type: 'string' },
          name: { type: 'string' },
          reason: { type: 'string' },
          similarity: { type: 'number' },
          difficulty: {
            type: 'string',
            enum: ['beginner', 'intermediate', 'advanced'],
          },
          muscleGroupMatch: { type: 'number' },
        },
        required: ['exerciseId', 'name', 'reason'],
      },
    },
    originalExerciseAnalysis: {
      type: 'object',
      properties: {
        primaryMuscles: {
          type: 'array',
          items: { type: 'string' },
        },
        secondaryMuscles: {
          type: 'array',
          items: { type: 'string' },
        },
        equipment: { type: 'string' },
        difficulty: { type: 'string' },
      },
    },
  },
  required: ['suggestions'],
} as const;
