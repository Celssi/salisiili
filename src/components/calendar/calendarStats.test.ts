import { describe, expect, it } from 'vitest';
import type { Workout } from '@/types';
import { computeWorkoutStats, workoutsInSummaryPeriod } from './calendarStats';

const w = (id: string, d: Date, exercises = 8, sets = 22): Workout =>
  ({
    id,
    date: { toDate: () => d },
    duration: 60,
    exercises: Array.from({ length: exercises }, (_, i) => ({
      exerciseId: `e${i}`,
      sets: Array.from({ length: i === 0 ? sets : 0 }, () => ({
        completed: true,
      })),
    })),
  }) as unknown as Workout;

// November 2026 month grid starts Mon 26.10. and ends Sun 6.12.
const oct31 = w('oct', new Date(2026, 9, 31, 9, 0));
const nov1 = w('nov1', new Date(2026, 10, 1, 0, 0));
const nov7 = w('nov7', new Date(2026, 10, 7, 8, 25));
const nov30late = w('nov30', new Date(2026, 10, 30, 23, 59));
const dec1 = w('dec', new Date(2026, 11, 1, 7, 0));

describe('workoutsInSummaryPeriod', () => {
  it('month summary excludes neighbouring-month days shown in the grid', () => {
    const inMonth = workoutsInSummaryPeriod(
      [oct31, nov7],
      'month',
      new Date(2026, 10, 10),
      2026
    );
    expect(inMonth.map(x => x.id)).toEqual(['nov7']);
    expect(computeWorkoutStats(inMonth)).toMatchObject({
      count: 1,
      exercises: 8,
      completedSets: 22,
    });
  });
  it('keeps the first and last moment of the month', () => {
    const ids = workoutsInSummaryPeriod(
      [oct31, nov1, nov30late, dec1],
      'month',
      new Date(2026, 10, 15),
      2026
    ).map(x => x.id);
    expect(ids).toEqual(['nov1', 'nov30']);
  });
  it('week view keeps the whole week across a month boundary', () => {
    expect(
      workoutsInSummaryPeriod(
        [oct31, nov1],
        'week',
        new Date(2026, 9, 30),
        2026
      )
    ).toHaveLength(2);
  });
});
