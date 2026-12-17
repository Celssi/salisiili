import { adjustRestSeconds } from '@/lib/restTime';
import { weekKey } from '@/lib/training';
import type { ExerciseSet, Workout, WorkoutExercise } from '@/types';

export type RestTimerState = {
  seconds: number;
  isResting: boolean;
  /** Rest length used for the next rests of this workout. */
  restDuration: number;
};

export type RestTimerAction =
  | { type: 'start'; seconds: number }
  | { type: 'setRestDuration'; seconds: number }
  | { type: 'tick' }
  | { type: 'stop' }
  | { type: 'adjust'; deltaSeconds: number }
  | { type: 'reset' };

export function restTimerReducer(
  state: RestTimerState,
  action: RestTimerAction
): RestTimerState {
  switch (action.type) {
    case 'start':
      return {
        seconds: action.seconds,
        isResting: true,
        restDuration: action.seconds,
      };
    case 'setRestDuration':
      return { ...state, restDuration: action.seconds };
    case 'tick':
      if (state.seconds <= 1) {
        return { ...state, seconds: 0, isResting: false };
      }
      return { ...state, seconds: state.seconds - 1 };
    case 'stop':
      return { ...state, isResting: false };
    case 'adjust': {
      const restDuration = adjustRestSeconds(
        state.restDuration,
        action.deltaSeconds
      );
      return {
        ...state,
        restDuration,
        // The new value replaces the remaining time of a running timer.
        seconds: state.isResting ? restDuration : state.seconds,
      };
    }
    case 'reset':
      return {
        seconds: 0,
        isResting: false,
        restDuration: state.restDuration,
      };
    default:
      return state;
  }
}

export const calculateOptimalTemplateWeight = (sets: ExerciseSet[]): number => {
  const completedSets = sets.filter(set => set.completed);
  if (completedSets.length === 0) return 0;
  return Math.max(...completedSets.map(set => set.weight));
};

/** Monday of the given week (or this week) as local midnight. */
export const getWeekStartDate = (date: Date = new Date()): Date => {
  const [year, month, day] = weekKey(date).split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 0, 0, 0, 0);
};

export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const formatWorkoutDuration = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const areAllSetsCompleted = (exercise: WorkoutExercise): boolean => {
  return exercise.sets.length > 0 && exercise.sets.every(set => set.completed);
};

export const isWorkoutCompleted = (workout: Workout): boolean => {
  return (
    workout.exercises.length > 0 &&
    workout.exercises.every(exercise => areAllSetsCompleted(exercise))
  );
};

export const isMoreThanWeekAgo = (date: Date): boolean => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);
  const diffDays = Math.floor(
    (now.getTime() - compareDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays > 7;
};
