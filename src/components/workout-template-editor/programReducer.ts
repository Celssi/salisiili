import { WorkoutProgram, WorkoutTemplate, DEFAULT_EXERCISES } from '@/types';
import { createTemplateExerciseDefaults } from '@/lib/exerciseMeasurement';

export type ProgramAction =
  | { type: 'RESET'; program: WorkoutProgram }
  | {
      type: 'SET_FIELD';
      field: 'name' | 'description' | 'weeklyFrequency';
      value: string | number;
    }
  | { type: 'ADD_TEMPLATE' }
  | { type: 'DELETE_TEMPLATE'; index: number }
  | {
      type: 'UPDATE_TEMPLATE';
      index: number;
      field: keyof WorkoutTemplate;
      value: WorkoutTemplate[keyof WorkoutTemplate];
    }
  | { type: 'ADD_EXERCISE'; templateIndex: number }
  | { type: 'REMOVE_EXERCISE'; templateIndex: number; exerciseIndex: number }
  | {
      type: 'UPDATE_EXERCISE';
      templateIndex: number;
      exerciseIndex: number;
      field: string;
      value: string | number;
    };

export function programReducer(
  state: WorkoutProgram,
  action: ProgramAction
): WorkoutProgram {
  switch (action.type) {
    case 'RESET':
      return structuredClone(action.program);
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'ADD_TEMPLATE': {
      const newTemplate: WorkoutTemplate = {
        id: `template_${Date.now()}`,
        name: 'Uusi harjoitus',
        exercises: [],
        restTime: 120,
      };
      return { ...state, templates: [...state.templates, newTemplate] };
    }
    case 'DELETE_TEMPLATE':
      return {
        ...state,
        templates: state.templates.filter((_, i) => i !== action.index),
      };
    case 'UPDATE_TEMPLATE':
      return {
        ...state,
        templates: state.templates.map((template, i) =>
          i === action.index
            ? { ...template, [action.field]: action.value }
            : template
        ),
      };
    case 'ADD_EXERCISE': {
      const newExercise = createTemplateExerciseDefaults(
        DEFAULT_EXERCISES[0].id,
        { targetWeight: 10 }
      );
      return {
        ...state,
        templates: state.templates.map((template, i) =>
          i === action.templateIndex
            ? { ...template, exercises: [...template.exercises, newExercise] }
            : template
        ),
      };
    }
    case 'REMOVE_EXERCISE':
      return {
        ...state,
        templates: state.templates.map((template, i) =>
          i === action.templateIndex
            ? {
                ...template,
                exercises: template.exercises.filter(
                  (_, ei) => ei !== action.exerciseIndex
                ),
              }
            : template
        ),
      };
    case 'UPDATE_EXERCISE':
      return {
        ...state,
        templates: state.templates.map((template, i) =>
          i === action.templateIndex
            ? {
                ...template,
                exercises: template.exercises.map((exercise, ei) => {
                  if (ei !== action.exerciseIndex) {
                    return exercise;
                  }
                  if (action.field === 'exerciseId') {
                    return createTemplateExerciseDefaults(
                      String(action.value),
                      { targetSets: exercise.targetSets }
                    );
                  }
                  return { ...exercise, [action.field]: action.value };
                }),
              }
            : template
        ),
      };
    default:
      return state;
  }
}
