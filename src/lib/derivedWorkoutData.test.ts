import { describe, expect, it } from 'vitest';
import type { Workout } from '@/types';
import {
  computeExerciseStatsFromWorkouts,
  exercisesWithCompletedSets,
  revertedTemplateWeight,
} from './derivedWorkoutData';

const ts = (iso: string) => ({ toMillis: () => Date.parse(iso) });
const workout = (
  id: string,
  iso: string,
  sets: Array<[number, number, boolean, string?]>,
  exerciseId = 'hauis',
  completed = true
): Workout =>
  ({
    id,
    userId: 'u',
    date: ts(iso),
    completed,
    exercises: [
      {
        exerciseId,
        sets: sets.map(([reps, weight, done, at], i) => ({
          id: `${id}-${i}`,
          reps,
          weight,
          completed: done,
          completedAt: at ? ts(at) : undefined,
        })),
      },
    ],
  }) as unknown as Workout;

const real1 = workout('a', '2026-11-03T08:00:00Z', [
  [10, 10, true, '2026-11-03T08:10:00Z'],
  [8, 12, true, '2026-11-03T08:15:00Z'],
]);
const real2 = workout('b', '2026-11-07T08:00:00Z', [
  [10, 12, true, '2026-11-07T08:10:00Z'],
  [8, 12, false],
]);
const qaTest = workout('qa', '2026-11-10T10:50:00Z', [
  [2, 1, true, '2026-11-10T10:51:00Z'],
  [10, 1, false],
  [10, 1, false],
]);

describe('computeExerciseStatsFromWorkouts', () => {
  it('rebuilds stats from remaining history only', () => {
    expect(computeExerciseStatsFromWorkouts([real1, real2], 'hauis')).toEqual({
      maxWeight: 12,
      lastWeight: 12,
      totalSets: 3,
      totalReps: 28,
      lastSetMillis: Date.parse('2026-11-07T08:10:00Z'),
    });
  });
  it('includes the QA set while it exists, excludes it once deleted', () => {
    const withQa = computeExerciseStatsFromWorkouts(
      [real1, real2, qaTest],
      'hauis'
    );
    expect(withQa?.lastWeight).toBe(1);
    const without = computeExerciseStatsFromWorkouts([real1, real2], 'hauis');
    expect(without?.lastWeight).toBe(12);
  });
  it('returns null when nothing is left', () => {
    expect(computeExerciseStatsFromWorkouts([qaTest], 'other')).toBeNull();
  });
});

describe('revertedTemplateWeight', () => {
  it('restores the latest remaining workout weight when the deleted one set it', () => {
    expect(revertedTemplateWeight(1, qaTest, [real1, real2], 'hauis')).toBe(12);
  });
  it('leaves a template that was not set by the deleted workout', () => {
    expect(
      revertedTemplateWeight(12, qaTest, [real1, real2], 'hauis')
    ).toBeNull();
  });
  it('leaves it when a newer workout exists', () => {
    expect(revertedTemplateWeight(10, real1, [real2], 'hauis')).toBeNull();
  });
  it('ignores incomplete deleted workouts', () => {
    const ongoing = { ...qaTest, completed: false } as Workout;
    expect(
      revertedTemplateWeight(1, ongoing, [real1, real2], 'hauis')
    ).toBeNull();
  });
});

describe('exercisesWithCompletedSets', () => {
  it('lists only exercises with completed sets', () => {
    expect(exercisesWithCompletedSets(qaTest)).toEqual(['hauis']);
    expect(
      exercisesWithCompletedSets(workout('x', '2026-11-01', [[5, 5, false]]))
    ).toEqual([]);
  });
});
