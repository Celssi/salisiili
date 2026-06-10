'use client';

import { ExerciseSelectionDialog } from '@/components/workout/ExerciseSelectionDialog';
import { ExerciseVideoDialog } from '@/components/workout/ExerciseVideoDialog';
import { ContinueOngoingWorkoutDialog } from '@/components/workout/ContinueOngoingWorkoutDialog';
import { WorkoutFinishPromptDialog } from '@/components/workout/WorkoutFinishPromptDialog';
import { ReplaceExerciseDialog } from '@/components/workout/ReplaceExerciseDialog';
import type { WorkoutActiveDialogsProps } from '@/components/workout/workoutActiveScreen.types';

export function WorkoutActiveDialogs({
  open,
  theme,
  exerciseDialog,
  videoDialog,
  continueDialog,
  replaceDialog,
  finishDialog,
}: WorkoutActiveDialogsProps) {
  const {
    secondaryTextFg,
    tertiaryTextFg,
    emphasisTextFg,
    accentPurpleHeadingFg,
    accentPurpleSoftFg,
    accentBlueSoftFg,
    weekSummaryTitleFg,
    ongoingSubFg,
  } = theme;

  return (
    <>
      <ExerciseSelectionDialog
        open={open.exercise}
        onClose={exerciseDialog.onClose}
        selectedExercises={exerciseDialog.selectedExercises}
        onToggleExercise={exerciseDialog.onToggleExercise}
        onAddExercises={exerciseDialog.onAddExercises}
        secondaryTextFg={secondaryTextFg}
      />

      <ExerciseVideoDialog
        open={open.video}
        onClose={videoDialog.onClose}
        exercise={videoDialog.exercise}
        videoData={videoDialog.videoData}
        secondaryTextFg={secondaryTextFg}
        tertiaryTextFg={tertiaryTextFg}
        emphasisTextFg={emphasisTextFg}
      />

      <ContinueOngoingWorkoutDialog
        open={open.continue}
        onClose={continueDialog.onClose}
        ongoingWorkout={continueDialog.ongoingWorkout}
        secondaryTextFg={secondaryTextFg}
        tertiaryTextFg={tertiaryTextFg}
        onContinue={continueDialog.onContinue}
        onDiscard={continueDialog.onDiscard}
      />

      <ReplaceExerciseDialog
        state={replaceDialog.state}
        activeProgram={replaceDialog.activeProgram}
        secondaryTextFg={secondaryTextFg}
        tertiaryTextFg={tertiaryTextFg}
        emphasisTextFg={emphasisTextFg}
        accentPurpleHeadingFg={accentPurpleHeadingFg}
        accentPurpleSoftFg={accentPurpleSoftFg}
        accentBlueSoftFg={accentBlueSoftFg}
        weekSummaryTitleFg={weekSummaryTitleFg}
        ongoingSubFg={ongoingSubFg}
        onClose={replaceDialog.onClose}
        onFetchAISuggestions={replaceDialog.onFetchAISuggestions}
        onOpenManualSelection={replaceDialog.onOpenManualSelection}
        onSearchTermChange={replaceDialog.onSearchTermChange}
        onSelectManualExercise={replaceDialog.onSelectManualExercise}
        onSelectSuggestion={replaceDialog.onSelectSuggestion}
        onReplaceExercise={replaceDialog.onReplaceExercise}
        onGoBackToSuggestions={replaceDialog.onGoBackToSuggestions}
        onGoBackToChoice={replaceDialog.onGoBackToChoice}
      />

      <WorkoutFinishPromptDialog
        open={open.finish}
        onClose={finishDialog.onClose}
        onFinish={finishDialog.onFinish}
        secondaryTextFg={secondaryTextFg}
      />
    </>
  );
}
