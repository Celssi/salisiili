import type {
  ExerciseVideoData,
  ReplaceExerciseDialogState,
} from '@/components/workout/workoutViewState';
import type { Exercise, ExerciseSet, Workout, WorkoutProgram } from '@/types';
import type { ExerciseProgression } from '@/lib/training';

export type WorkoutDialogOpenState = {
  exercise: boolean;
  video: boolean;
  continue: boolean;
  finish: boolean;
};

export type WorkoutRestSession = {
  resting: boolean;
  seconds: number;
  elapsed: number;
  onStop: () => void;
  /** Change the rest length for this workout by a step (in seconds). */
  onAdjust: (deltaSeconds: number) => void;
  /** Step size for +/- adjustments, in seconds. */
  stepSeconds: number;
};

export type WorkoutSetEditSession = {
  modes: Record<string, boolean>;
  drafts: Record<string, string>;
  checkEditMode: (exerciseIndex: number, setIndex: number) => boolean;
  onToggleMode: (exerciseIndex: number, setIndex: number) => void;
  onDraftChange: (key: string, value: string) => void;
};

export type WorkoutActiveTheme = {
  panelBg: string;
  homeBorder: string;
  tertiaryTextFg: string;
  secondaryTextFg: string;
  setMetaFg: string;
  emphasisTextFg: string;
  accentPurpleHeadingFg: string;
  accentPurpleSoftFg: string;
  accentBlueSoftFg: string;
  weekSummaryTitleFg: string;
  ongoingSubFg: string;
};

export type WorkoutActiveDialogsProps = {
  open: WorkoutDialogOpenState;
  theme: Pick<
    WorkoutActiveTheme,
    | 'secondaryTextFg'
    | 'tertiaryTextFg'
    | 'emphasisTextFg'
    | 'accentPurpleHeadingFg'
    | 'accentPurpleSoftFg'
    | 'accentBlueSoftFg'
    | 'weekSummaryTitleFg'
    | 'ongoingSubFg'
  >;
  exerciseDialog: {
    selectedExercises: Exercise[];
    onClose: () => void;
    onToggleExercise: (exercise: Exercise) => void;
    onAddExercises: () => void;
  };
  videoDialog: {
    onClose: () => void;
    exercise: Exercise | null;
    videoData: ExerciseVideoData;
  };
  continueDialog: {
    onClose: () => void;
    ongoingWorkout: Workout | null;
    onContinue: () => void;
    onDiscard: () => void;
  };
  replaceDialog: {
    state: ReplaceExerciseDialogState;
    activeProgram: WorkoutProgram | null;
    onClose: () => void;
    onFetchAISuggestions: () => void;
    onOpenManualSelection: () => void;
    onSearchTermChange: (searchTerm: string) => void;
    onSelectManualExercise: (exercise: Exercise) => void;
    onSelectSuggestion: (
      suggestion: ReplaceExerciseDialogState['suggestions'][number]
    ) => void;
    onReplaceExercise: (replaceInTemplate: boolean) => void;
    onGoBackToSuggestions: () => void;
    onGoBackToChoice: () => void;
  };
  finishDialog: {
    onClose: () => void;
    onFinish: () => void;
  };
};

export type WorkoutActiveScreenProps = {
  currentWorkout: Workout;
  rest: WorkoutRestSession;
  setEdit: WorkoutSetEditSession;
  theme: WorkoutActiveTheme;
  collapsedExercises: Set<string>;
  /** Last session and next step per exercise id, when there is history. */
  progression: Record<string, ExerciseProgression>;
  onAddExercise: () => void;
  onFinishWorkout: () => void;
  onToggleExerciseCollapse: (exerciseId: string) => void;
  onOpenReplaceExercise: (exerciseIndex: number) => void;
  onShowExerciseVideo: (exercise: Exercise) => void;
  onUpdateSet: (
    exerciseIndex: number,
    setIndex: number,
    updates: Partial<ExerciseSet>
  ) => void;
  onCompleteSet: (exerciseIndex: number, setIndex: number) => void;
  onUncompleteSet: (exerciseIndex: number, setIndex: number) => void;
  dialogs: WorkoutActiveDialogsProps;
};
