import { describe, expect, it } from 'vitest';
import type { Workout } from '@/types';
import {
  checkRecord,
  estimatedMax,
  formatScore,
  progressionFor,
  lastSession,
  meetsTarget,
  muscleBalance,
  progressionTarget,
  recordEvents,
  tonnage,
  tonnageComparison,
  weekChain,
  weekKey,
} from './training';

const at = (date: Date) => ({ toMillis: () => date.getTime() });
const day = (month: number, date: number) => new Date(2026, month, date, 18);

const workout = (
  id: string,
  date: Date,
  sets: Array<[number, number]>,
  exerciseId = 'penkki',
  groups = ['chest'],
  completed = true
): Workout =>
  ({
    id,
    userId: 'u',
    date: at(date),
    completed,
    exercises: [
      {
        exerciseId,
        exercise: { id: exerciseId, name: exerciseId, muscle_groups: groups },
        targetWeight: 0,
        sets: sets.map(([weight, reps], index) => ({
          id: `${id}-${index}`,
          weight,
          reps,
          completed: true,
        })),
      },
    ],
  }) as unknown as Workout;

describe('weekChain', () => {
  // Thursday 12 Nov 2026
  const now = day(10, 12);

  it('counts this week and the weeks in a row before it', () => {
    const workouts = [
      workout('a', day(10, 9), [[50, 8]]),
      workout('b', day(10, 11), [[50, 8]]),
      workout('c', day(10, 3), [[50, 8]]),
      workout('d', day(10, 5), [[50, 8]]),
      workout('e', day(9, 27), [[50, 8]]),
    ];
    expect(weekChain(workouts, now, 2, [])).toMatchObject({
      thisWeek: 2,
      met: true,
      chain: 2,
    });
  });

  it('skips pause weeks without breaking the chain', () => {
    const workouts = [
      workout('a', day(10, 3), [[50, 8]]),
      workout('b', day(10, 5), [[50, 8]]),
      workout('c', day(9, 20), [[50, 8]]),
      workout('d', day(9, 22), [[50, 8]]),
    ];
    // The week of 26 Oct had no workouts but was paused.
    expect(weekChain(workouts, now, 2, ['2026-10-26']).chain).toBe(2);
    expect(weekChain(workouts, now, 2, []).chain).toBe(1);
    expect(weekKey(now)).toBe('2026-11-09');
  });
});

describe('records', () => {
  it('estimates the one-rep max with Epley', () => {
    expect(estimatedMax(100, 1)).toBe(100);
    expect(estimatedMax(60, 10)).toBe(80);
    expect(estimatedMax(0, 10)).toBe(0);
  });

  it('counts more reps at the same weight as a record', () => {
    const events = recordEvents([
      workout('a', day(10, 2), [[60, 8]]),
      workout('b', day(10, 5), [[60, 10]]),
      workout('c', day(10, 9), [[60, 9]]),
    ]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ reps: 10, score: 80, previous: 76 });
  });
});

describe('progression targets', () => {
  it('adds a rep, then weight at the top of the range', () => {
    const history = [
      workout('a', day(10, 2), [
        [60, 8],
        [60, 9],
        [60, 8],
      ]),
    ];
    const last = lastSession(history, 'penkki');
    expect(last?.sets).toHaveLength(3);
    expect(progressionTarget(last!, 'weight')).toEqual({ reps: 9, weight: 60 });
    const top = lastSession(
      [
        workout('b', day(10, 2), [
          [60, 12],
          [60, 12],
        ]),
      ],
      'penkki'
    );
    expect(progressionTarget(top!, 'weight')).toEqual({
      reps: 8,
      weight: 62.5,
    });
  });

  it('checks a set against the target', () => {
    const target = { reps: 9, weight: 60 };
    expect(meetsTarget({ reps: 9, weight: 60 }, target, 'weight')).toBe(true);
    expect(meetsTarget({ reps: 8, weight: 60 }, target, 'weight')).toBe(false);
    expect(meetsTarget({ reps: 6, weight: 65 }, target, 'weight')).toBe(true);
  });
});

describe('tonnage', () => {
  it('sums weight times reps and finds a comparison', () => {
    const workouts = [
      workout('a', day(10, 2), [
        [100, 10],
        [100, 10],
      ]),
    ];
    expect(tonnage(workouts, 0)).toBe(2000);
    expect(tonnageComparison(2000)).toEqual({ emoji: '🚗', text: '1 auto' });
    expect(tonnageComparison(18400)).toEqual({
      emoji: '🚌',
      text: '2 linja-autoa',
    });
    expect(tonnageComparison(2)).toBe(null);
  });
});

describe('muscleBalance', () => {
  it('compares this week with the usual muscle groups', () => {
    const now = day(10, 12);
    const workouts = [
      workout('a', day(10, 10), [[50, 8]], 'penkki', ['chest', 'triceps']),
      workout('b', day(10, 3), [[80, 8]], 'kyykky', ['quads', 'glutes']),
    ];
    expect(muscleBalance(workouts, now)).toEqual({
      trained: ['chest', 'triceps'],
      missing: ['glutes', 'quads'],
      balanced: false,
    });
  });
});

describe('in-workout helpers', () => {
  it('flags a set that beats earlier workouts', () => {
    const history = [workout('a', day(10, 2), [[60, 8]])];
    const current = workout('now', day(10, 9), [
      [60, 10],
      [60, 8],
    ]);
    expect(checkRecord(history, current, 0, 0)).toMatchObject({
      score: 80,
      previous: 76,
    });
    // The second set no longer beats the first set of the same workout.
    expect(checkRecord(history, current, 0, 1)).toBe(null);
    // Without history there is nothing to beat.
    expect(checkRecord([], current, 0, 0)).toBe(null);
  });

  it('describes the last session and the next step', () => {
    const history = [
      workout('a', day(10, 2), [
        [60, 8],
        [60, 9],
        [60, 8],
      ]),
    ];
    const current = workout('now', day(10, 9), [[60, 8]]);
    const progression = progressionFor(history, current.exercises[0]!, 'now');
    expect(progression).toMatchObject({
      lastText: '8, 9, 8 @ 60 kg',
      targetText: '9 × 60 kg',
    });
    expect(formatScore(82.5, 'weight')).toBe('82,5 kg');
  });
});
