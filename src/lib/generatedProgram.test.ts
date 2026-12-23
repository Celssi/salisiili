import { describe, expect, it } from 'vitest';
import {
  clampRecommendedSets,
  clampRecommendedWeight,
  isKnownExerciseId,
  sanitizeGeneratedProgram,
} from './generatedProgram';

describe('sanitizeGeneratedProgram', () => {
  it('drops unknown exercise ids and empty templates', () => {
    const sanitized = sanitizeGeneratedProgram({
      programName: ' Voima ',
      description: 'Ohjelma',
      weeklyFrequency: 3,
      templates: [
        {
          name: 'A',
          restTime: 90,
          exercises: [
            {
              exerciseId: 'not-a-real-exercise',
              targetSets: 3,
              targetReps: 10,
              targetWeight: 20,
            },
            {
              exerciseId: 'lankku',
              targetSets: 99,
              targetReps: 1,
              targetWeight: 45,
            },
          ],
        },
        { name: 'Empty', restTime: 60, exercises: [] },
      ],
      progressionPlan: 'Nosta',
      notes: '',
    });

    expect(sanitized).not.toBeNull();
    expect(sanitized?.programName).toBe('Voima');
    expect(sanitized?.templates).toHaveLength(1);
    expect(sanitized?.templates[0]?.exercises).toEqual([
      {
        exerciseId: 'lankku',
        targetSets: 10,
        targetReps: 1,
        targetWeight: 45,
      },
    ]);
  });

  it('returns null when no known exercises remain', () => {
    expect(
      sanitizeGeneratedProgram({
        programName: 'X',
        templates: [
          {
            name: 'A',
            restTime: 60,
            exercises: [
              {
                exerciseId: 'ghost',
                targetSets: 3,
                targetReps: 8,
                targetWeight: 10,
              },
            ],
          },
        ],
      })
    ).toBeNull();
  });
});

describe('recommendation clamps', () => {
  it('accepts catalog ids and rejects others', () => {
    expect(isKnownExerciseId('lankku')).toBe(true);
    expect(isKnownExerciseId('ghost')).toBe(false);
  });

  it('clamps weights to half-kilo steps within range', () => {
    expect(clampRecommendedWeight(22.4)).toBe(22.5);
    expect(clampRecommendedWeight(-1)).toBeNull();
    expect(clampRecommendedSets(0)).toBeNull();
    expect(clampRecommendedSets(4)).toBe(4);
  });
});
