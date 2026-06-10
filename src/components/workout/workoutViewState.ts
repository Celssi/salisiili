import type { Dispatch } from 'react';
import type { Timestamp } from 'firebase/firestore';
import type { Exercise, User, Workout, WorkoutProgram } from '@/types';

export type ExerciseVideoData = {
  stats: { lastWeight: number; maxWeight: number } | null;
  progress: { date: Timestamp; maxWeight: number }[];
};

export const EMPTY_EXERCISE_VIDEO: ExerciseVideoData = {
  stats: null,
  progress: [],
};

export type WorkoutSessionState = {
  currentWorkout: Workout | null;
  selectedExercises: Exercise[];
  selectedExerciseForVideo: Exercise | null;
  collapsedExercises: Set<string>;
  exerciseVideoData: ExerciseVideoData;
};

export const initialWorkoutSessionState: WorkoutSessionState = {
  currentWorkout: null,
  selectedExercises: [],
  selectedExerciseForVideo: null,
  collapsedExercises: new Set(),
  exerciseVideoData: EMPTY_EXERCISE_VIDEO,
};

export type WorkoutSessionAction =
  | { type: 'SET_CURRENT_WORKOUT'; workout: Workout | null }
  | { type: 'SET_SELECTED_EXERCISES'; exercises: Exercise[] }
  | { type: 'TOGGLE_SELECTED_EXERCISE'; exercise: Exercise }
  | { type: 'SET_SELECTED_EXERCISE_FOR_VIDEO'; exercise: Exercise | null }
  | { type: 'SET_EXERCISE_VIDEO_DATA'; data: ExerciseVideoData }
  | {
      type: 'PATCH_COLLAPSED_EXERCISES';
      updater: (prev: Set<string>) => Set<string>;
    };

export function workoutSessionReducer(
  state: WorkoutSessionState,
  action: WorkoutSessionAction
): WorkoutSessionState {
  switch (action.type) {
    case 'SET_CURRENT_WORKOUT':
      return { ...state, currentWorkout: action.workout };
    case 'SET_SELECTED_EXERCISES':
      return { ...state, selectedExercises: action.exercises };
    case 'TOGGLE_SELECTED_EXERCISE': {
      const { exercise } = action;
      const exists = state.selectedExercises.some(e => e.id === exercise.id);
      return {
        ...state,
        selectedExercises: exists
          ? state.selectedExercises.filter(e => e.id !== exercise.id)
          : [...state.selectedExercises, exercise],
      };
    }
    case 'SET_SELECTED_EXERCISE_FOR_VIDEO':
      return { ...state, selectedExerciseForVideo: action.exercise };
    case 'SET_EXERCISE_VIDEO_DATA':
      return { ...state, exerciseVideoData: action.data };
    case 'PATCH_COLLAPSED_EXERCISES':
      return {
        ...state,
        collapsedExercises: action.updater(state.collapsedExercises),
      };
  }
}

export function setCurrentWorkout(
  dispatch: Dispatch<WorkoutSessionAction>,
  workout: Workout | null
) {
  dispatch({ type: 'SET_CURRENT_WORKOUT', workout });
}

export function patchCollapsedExercises(
  dispatch: Dispatch<WorkoutSessionAction>,
  updater: (prev: Set<string>) => Set<string>
) {
  dispatch({ type: 'PATCH_COLLAPSED_EXERCISES', updater });
}

export interface WeeklyWorkoutStats {
  templateCounts: Record<string, number>;
  totalWorkouts: number;
  lastWorkoutDate: Date | null;
  lastTemplateId: string | null;
}

const INITIAL_WEEKLY_STATS: WeeklyWorkoutStats = {
  templateCounts: {},
  totalWorkouts: 0,
  lastWorkoutDate: null,
  lastTemplateId: null,
};

export type WorkoutDataState = {
  userProfile: User | null;
  activeProgram: WorkoutProgram | null;
  ongoingWorkout: Workout | null;
  stats: WeeklyWorkoutStats;
  suggestedTemplateIndex: number;
};

export const initialWorkoutDataState: WorkoutDataState = {
  userProfile: null,
  activeProgram: null,
  ongoingWorkout: null,
  stats: INITIAL_WEEKLY_STATS,
  suggestedTemplateIndex: 0,
};

type AppDataSlice = Pick<
  WorkoutDataState,
  'userProfile' | 'activeProgram' | 'ongoingWorkout'
>;

export type WorkoutDataAction =
  | {
      type: 'SET_PROFILE_DATA';
      userProfile: User | null;
      activeProgram: WorkoutProgram | null;
      ongoingWorkout: Workout | null;
    }
  | {
      type: 'PATCH_APP_DATA';
      updater: (prev: AppDataSlice) => AppDataSlice;
    }
  | {
      type: 'SET_WEEKLY_PLANNING';
      stats: WeeklyWorkoutStats;
      suggestedTemplateIndex: number;
    };

export function workoutDataReducer(
  state: WorkoutDataState,
  action: WorkoutDataAction
): WorkoutDataState {
  switch (action.type) {
    case 'SET_PROFILE_DATA':
      return {
        ...state,
        userProfile: action.userProfile,
        activeProgram: action.activeProgram,
        ongoingWorkout: action.ongoingWorkout,
      };
    case 'PATCH_APP_DATA': {
      const next = action.updater({
        userProfile: state.userProfile,
        activeProgram: state.activeProgram,
        ongoingWorkout: state.ongoingWorkout,
      });
      return { ...state, ...next };
    }
    case 'SET_WEEKLY_PLANNING':
      return {
        ...state,
        stats: action.stats,
        suggestedTemplateIndex: action.suggestedTemplateIndex,
      };
  }
}

export type ReplaceExerciseDialogState = {
  isOpen: boolean;
  exerciseIndex: number;
  exercise: Exercise;
  suggestions: Array<{
    exerciseId: string;
    name: string;
    reason: string;
    similarity: number;
  }>;
  loading: boolean;
  selectedSuggestion: {
    exerciseId: string;
    name: string;
    reason: string;
    similarity: number;
  } | null;
  showReplaceOptions: boolean;
  mode: 'choice' | 'ai' | 'manual';
  searchTerm: string;
};

export const closedReplaceExerciseState: ReplaceExerciseDialogState = {
  isOpen: false,
  exerciseIndex: -1,
  exercise: {} as Exercise,
  suggestions: [],
  loading: false,
  selectedSuggestion: null,
  showReplaceOptions: false,
  mode: 'choice',
  searchTerm: '',
};

export type SetEditState = {
  editModePerSet: Record<string, boolean>;
  weightDraftBySet: Record<string, string>;
};

export type WorkoutUiState = {
  setEdit: SetEditState;
  replaceExercise: ReplaceExerciseDialogState;
};

export const initialWorkoutUiState: WorkoutUiState = {
  setEdit: {
    editModePerSet: {},
    weightDraftBySet: {},
  },
  replaceExercise: closedReplaceExerciseState,
};

export type WorkoutUiAction =
  | {
      type: 'PATCH_SET_EDIT';
      updater: (prev: SetEditState) => SetEditState;
    }
  | {
      type: 'SET_REPLACE_EXERCISE';
      state: ReplaceExerciseDialogState;
    }
  | {
      type: 'PATCH_REPLACE_EXERCISE';
      updater: (prev: ReplaceExerciseDialogState) => ReplaceExerciseDialogState;
    };

export function workoutUiReducer(
  state: WorkoutUiState,
  action: WorkoutUiAction
): WorkoutUiState {
  switch (action.type) {
    case 'PATCH_SET_EDIT':
      return {
        ...state,
        setEdit: action.updater(state.setEdit),
      };
    case 'SET_REPLACE_EXERCISE':
      return {
        ...state,
        replaceExercise: action.state,
      };
    case 'PATCH_REPLACE_EXERCISE':
      return {
        ...state,
        replaceExercise: action.updater(state.replaceExercise),
      };
  }
}

export function patchAppData(
  dispatch: Dispatch<WorkoutDataAction>,
  updater: (prev: AppDataSlice) => AppDataSlice
) {
  dispatch({ type: 'PATCH_APP_DATA', updater });
}

export function patchSetEditState(
  dispatch: Dispatch<WorkoutUiAction>,
  updater: (prev: SetEditState) => SetEditState
) {
  dispatch({ type: 'PATCH_SET_EDIT', updater });
}

export function setReplaceExerciseDialogRoot(
  dispatch: Dispatch<WorkoutUiAction>,
  update:
    | ReplaceExerciseDialogState
    | ((prev: ReplaceExerciseDialogState) => ReplaceExerciseDialogState)
) {
  if (typeof update === 'function') {
    dispatch({ type: 'PATCH_REPLACE_EXERCISE', updater: update });
  } else {
    dispatch({ type: 'SET_REPLACE_EXERCISE', state: update });
  }
}
