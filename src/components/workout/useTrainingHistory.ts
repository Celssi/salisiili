'use client';

import { useCallback, useEffect, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { getUserWorkoutsByDateRange } from '@/lib/firestore';
import type { Workout } from '@/types';

/** A year and a bit, enough for week chains, records and comparisons. */
const HISTORY_DAYS = 370;

/**
 * Finished workouts of the last year. The game layer reads everything from
 * here, so records and targets also work for workouts done before it.
 */
export function useTrainingHistory(email: string | null | undefined) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!email) return;
    try {
      const now = new Date();
      const since = new Date(
        now.getTime() - HISTORY_DAYS * 24 * 60 * 60 * 1000
      );
      const all = await getUserWorkoutsByDateRange(
        email,
        Timestamp.fromDate(since),
        Timestamp.fromDate(now)
      );
      setWorkouts(all.filter(workout => workout.completed));
    } catch (error) {
      console.error('Error loading training history:', error);
    } finally {
      setLoaded(true);
    }
  }, [email]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { workouts, loaded, reload };
}
