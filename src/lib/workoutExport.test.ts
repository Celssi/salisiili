import { describe, expect, it } from 'vitest';
import {
  buildWorkoutHistoryCsv,
  buildWorkoutHistoryJson,
} from './workoutExport';
import type { Workout } from '@/types';

const workout = {
  id: 'w1',
  userId: 'user@example.com',
  date: { toDate: () => new Date('2026-12-01T10:00:00.000Z') },
  completed: true,
  duration: 45,
  notes: 'Hyvä treeni, kiitos',
  exercises: [
    {
      exerciseId: 'kyykky',
      exercise: { id: 'kyykky', name: 'Kyykky', muscle_groups: ['quads'] },
      targetWeight: 80,
      notes: '',
      sets: [
        { id: 's1', reps: 5, weight: 80, completed: true },
        { id: 's2', reps: 5, weight: 80, completed: true },
      ],
    },
  ],
  createdAt: { toDate: () => new Date() },
  updatedAt: { toDate: () => new Date() },
} as unknown as Workout;

describe('workout history export', () => {
  it('writes one CSV row per set and quotes commas', () => {
    const csv = buildWorkoutHistoryCsv([workout]);
    expect(csv).toContain('workoutId,date,completed');
    expect(csv.split('\n').filter(Boolean)).toHaveLength(3);
    expect(csv).toContain('"Hyvä treeni, kiitos"');
    expect(csv).toContain('Kyykky');
  });

  it('writes JSON with ISO dates', () => {
    const json = JSON.parse(
      buildWorkoutHistoryJson([workout], new Date('2026-12-23T00:00:00.000Z'))
    ) as { exportedAt: string; workouts: { date: string }[] };
    expect(json.exportedAt).toBe('2026-12-23T00:00:00.000Z');
    expect(json.workouts[0]?.date).toBe('2026-12-01T10:00:00.000Z');
  });
});
