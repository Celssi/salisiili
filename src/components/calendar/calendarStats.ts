import { endOfMonth, startOfMonth } from 'date-fns';
import type { Workout } from '@/types';

export type CalendarViewMode = 'week' | 'month' | 'year';

export interface WorkoutStats {
  count: number;
  exercises: number;
  avgDuration: number;
  completedSets: number;
}

/**
 * Workouts that belong to the summary of the current calendar period. The
 * month grid also shows (and loads) days from the neighbouring months to fill
 * whole weeks; those must not be counted in the month summary.
 */
export function workoutsInSummaryPeriod(
  workouts: Workout[],
  viewMode: CalendarViewMode,
  currentDate: Date,
  currentYear: number
): Workout[] {
  if (viewMode === 'month') {
    const start = startOfMonth(currentDate).getTime();
    const end = endOfMonth(currentDate).getTime();
    return workouts.filter(w => {
      const t = w.date.toDate().getTime();
      return t >= start && t <= end;
    });
  }
  if (viewMode === 'year') {
    return workouts.filter(w => w.date.toDate().getFullYear() === currentYear);
  }
  return workouts;
}

export function computeWorkoutStats(workouts: Workout[]): WorkoutStats {
  let exercises = 0;
  let totalDuration = 0;
  let completedSets = 0;
  for (const w of workouts) {
    exercises += w.exercises.length;
    totalDuration += w.duration || 0;
    for (const ex of w.exercises) {
      for (const set of ex.sets) {
        if (set.completed) completedSets++;
      }
    }
  }
  return {
    count: workouts.length,
    exercises,
    avgDuration: Math.round(totalDuration / Math.max(workouts.length, 1)),
    completedSets,
  };
}
