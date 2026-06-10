import type { ExerciseSet, Workout, WorkoutExercise } from '@/types';

export type RestTimerState = { seconds: number; isResting: boolean };

export type RestTimerAction =
  | { type: 'start'; seconds: number }
  | { type: 'tick' }
  | { type: 'stop' }
  | { type: 'reset' };

export function restTimerReducer(
  state: RestTimerState,
  action: RestTimerAction
): RestTimerState {
  switch (action.type) {
    case 'start':
      return { seconds: action.seconds, isResting: true };
    case 'tick':
      if (state.seconds <= 1) {
        return { seconds: 0, isResting: false };
      }
      return { ...state, seconds: state.seconds - 1 };
    case 'stop':
      return { ...state, isResting: false };
    case 'reset':
      return { seconds: 0, isResting: false };
    default:
      return state;
  }
}

export const calculateOptimalTemplateWeight = (sets: ExerciseSet[]): number => {
  const completedSets = sets.filter(set => set.completed);
  if (completedSets.length === 0) return 0;
  return Math.max(...completedSets.map(set => set.weight));
};

export const getWeekStartDate = (): Date => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - daysToSubtract);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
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
