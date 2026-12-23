import { adjustRestSeconds } from '@/lib/restTime';
import {
  defaultRepsForType,
  getExerciseMeasurementType,
  resolvePreferredLoad,
} from '@/lib/exerciseMeasurement';
import { weekKey } from '@/lib/training';
import type {
  ExerciseMeasurementType,
  ExerciseSet,
  Workout,
  WorkoutExercise,
  WorkoutTemplate,
} from '@/types';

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

export function plannedSets(
  exerciseId: string,
  count: number,
  reps: number,
  weight: number
): ExerciseSet[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${exerciseId}_set_${i + 1}`,
    reps,
    weight,
    completed: false,
  }));
}

export function heaviestPositiveWeight(
  sets: ExerciseSet[],
  fallback: number
): number {
  return sets.reduce((max, set) => {
    const weight = set.weight || 0;
    return weight > 0 ? Math.max(max, weight) : max;
  }, fallback);
}

export function replacementSets(
  oldSets: ExerciseSet[],
  newExerciseId: string,
  targetWeight: number,
  measurementType: ExerciseMeasurementType
): ExerciseSet[] {
  return oldSets.map((set, setIndex) => {
    const setWeight = set.completed ? set.weight : targetWeight;
    const setReps = set.completed
      ? set.reps || 0
      : defaultRepsForType(measurementType, set.reps);

    const newSet: ExerciseSet = {
      id: `${newExerciseId}_set_${setIndex + 1}`,
      reps: setReps,
      weight: setWeight,
      completed: set.completed || false,
    };

    if (set.completedAt) {
      newSet.completedAt = set.completedAt;
    }

    return newSet;
  });
}

/** Marks one set complete or incomplete without changing the others. */
export function withSetCompletion(
  exercise: WorkoutExercise,
  setIndex: number,
  completed: boolean,
  completedAt: ExerciseSet['completedAt']
): WorkoutExercise {
  return {
    ...exercise,
    sets: exercise.sets.map((s, idx) =>
      idx === setIndex
        ? completed
          ? { ...s, completed: true, completedAt }
          : { ...s, completed: false, completedAt: undefined }
        : s
    ),
  };
}

export function workoutWithExercise(
  workout: Workout,
  exerciseIndex: number,
  exercise: WorkoutExercise
): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((ex, idx) =>
      idx === exerciseIndex ? exercise : ex
    ),
  };
}

/** Firestore rejects undefined, so saved sets keep only defined fields. */
export function cleanExercisesForSave(
  exercises: WorkoutExercise[]
): WorkoutExercise[] {
  return exercises.map(exercise => {
    const cleanedExercise = { ...exercise };
    cleanedExercise.sets = cleanedExercise.sets.map(set => {
      const cleanSet: ExerciseSet = {
        id: set.id,
        reps: set.reps || 0,
        weight: set.weight || 0,
        completed: set.completed || false,
      };
      if (set.completedAt) {
        cleanSet.completedAt = set.completedAt;
      }
      return cleanSet;
    });
    return cleanedExercise;
  });
}

export function cleanReplacedExercises(
  exercises: WorkoutExercise[]
): WorkoutExercise[] {
  return exercises.map(exercise => {
    const cleanedExercise = { ...exercise };
    if (cleanedExercise.notes === undefined) {
      cleanedExercise.notes = '';
    }
    if (cleanedExercise.targetWeight === undefined) {
      cleanedExercise.targetWeight = resolvePreferredLoad(
        cleanedExercise.exercise
      );
    }

    cleanedExercise.sets = cleanedExercise.sets.map(set => {
      const cleanSet: ExerciseSet = {
        id: set.id,
        reps:
          set.reps ||
          defaultRepsForType(
            getExerciseMeasurementType(cleanedExercise.exercise)
          ),
        weight:
          set.weight ||
          resolvePreferredLoad(cleanedExercise.exercise, [
            cleanedExercise.targetWeight,
          ]),
        completed: set.completed || false,
      };

      if (set.completedAt) {
        cleanSet.completedAt = set.completedAt;
      }

      return cleanSet;
    });

    return cleanedExercise;
  });
}

/** Shallow-copies templates, then writes heavier completed loads in place. */
export function applyOptimalTemplateWeights(
  templates: WorkoutTemplate[],
  workoutExercises: WorkoutExercise[]
): { templates: WorkoutTemplate[]; updated: boolean } {
  const updatedTemplates = [...templates];
  let templatesUpdated = false;

  const templateExerciseIndexById = new Map<
    string,
    { templateIndex: number; exerciseIndex: number }[]
  >();
  updatedTemplates.forEach((template, templateIndex) => {
    template.exercises.forEach((templateExercise, exerciseIndex) => {
      const locations =
        templateExerciseIndexById.get(templateExercise.exerciseId) ?? [];
      locations.push({ templateIndex, exerciseIndex });
      templateExerciseIndexById.set(templateExercise.exerciseId, locations);
    });
  });

  for (const workoutExercise of workoutExercises) {
    const optimalWeight = calculateOptimalTemplateWeight(workoutExercise.sets);

    if (optimalWeight <= 0) continue;

    const locations = templateExerciseIndexById.get(workoutExercise.exerciseId);
    if (!locations) continue;

    for (const { templateIndex, exerciseIndex } of locations) {
      const templateExercise =
        updatedTemplates[templateIndex].exercises[exerciseIndex];
      const currentTemplateWeight = templateExercise.targetWeight || 0;

      if (Math.abs(optimalWeight - currentTemplateWeight) >= 2.5) {
        templateExercise.targetWeight = optimalWeight;
        templatesUpdated = true;
      }
    }
  }

  return { templates: updatedTemplates, updated: templatesUpdated };
}

export function replaceExerciseIdInTemplates(
  templates: WorkoutTemplate[],
  oldExerciseId: string,
  newExerciseId: string
): { templates: WorkoutTemplate[]; updated: boolean } {
  const updatedTemplates = [...templates];
  let templateUpdated = false;

  const oldExerciseLocations = new Map<number, number[]>();
  updatedTemplates.forEach((template, templateIndex) => {
    const indices: number[] = [];
    template.exercises.forEach((templateExercise, exerciseIndex) => {
      if (templateExercise.exerciseId === oldExerciseId) {
        indices.push(exerciseIndex);
      }
    });
    if (indices.length > 0) {
      oldExerciseLocations.set(templateIndex, indices);
    }
  });

  for (const [templateIndex, exerciseIndices] of oldExerciseLocations) {
    for (const exerciseIndex of exerciseIndices) {
      updatedTemplates[templateIndex].exercises[exerciseIndex] = {
        ...updatedTemplates[templateIndex].exercises[exerciseIndex],
        exerciseId: newExerciseId,
      };
      templateUpdated = true;
    }
  }

  return { templates: updatedTemplates, updated: templateUpdated };
}
