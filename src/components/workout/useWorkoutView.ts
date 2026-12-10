'use client';

import { useDisclosure } from '@chakra-ui/react';
import { toaster } from '@/components/ui/toaster-store';
import { useTrainingHistory } from '@/components/workout/useTrainingHistory';
import { useTrainingSummary } from '@/components/workout/useTrainingSummary';
import { checkRecord, formatResult, progressionFor } from '@/lib/training';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef, useReducer, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getAuthHeaders } from '@/lib/apiAuthClient';
import {
  createWorkout,
  updateWorkout,
  deleteWorkout,
  getUser,
  updateExerciseStats,
  saveExerciseWeight,
  getUserExerciseStats,
  getExerciseProgressHistory,
  getActiveWorkoutProgram,
  getUserOngoingWorkout,
  updateWorkoutProgram,
  getUserWorkoutsByDateRange,
} from '@/lib/firestore';
import {
  Workout,
  WorkoutExercise,
  ExerciseSet,
  Exercise,
  DEFAULT_EXERCISES,
  WorkoutTemplate,
} from '@/types';
import { Timestamp } from 'firebase/firestore';
import { useColorModeValue } from '@/components/ui/color-mode';
import { getSetEditKey } from '@/components/workout/setEditUtils';
import {
  defaultRepsForType,
  formatCompletedSet,
  getExerciseMeasurementType,
  resolvePreferredLoad,
} from '@/lib/exerciseMeasurement';
import {
  areAllSetsCompleted,
  calculateOptimalTemplateWeight,
  getWeekStartDate,
  isMoreThanWeekAgo,
  isWorkoutCompleted,
  restTimerReducer,
} from '@/components/workout/workoutViewHelpers';
import {
  closedReplaceExerciseState,
  EMPTY_EXERCISE_VIDEO,
  initialWorkoutDataState,
  initialWorkoutSessionState,
  initialWorkoutUiState,
  patchAppData,
  patchCollapsedExercises,
  patchSetEditState,
  setCurrentWorkout as dispatchCurrentWorkout,
  setReplaceExerciseDialogRoot,
  workoutDataReducer,
  workoutSessionReducer,
  workoutUiReducer,
} from '@/components/workout/workoutViewState';
import {
  DEFAULT_REST_SECONDS,
  REST_ADJUST_STEP_SECONDS,
  findTemplateRestSeconds,
  restSecondsAfterSet,
} from '@/lib/restTime';

const DEFAULT_EXERCISES_BY_ID = new Map(
  DEFAULT_EXERCISES.map(exercise => [exercise.id, exercise])
);

interface WorkoutViewProps {
  onOngoingWorkoutStatusChange?: (hasOngoing: boolean) => void;
}

export function useWorkoutView({
  onOngoingWorkoutStatusChange,
}: WorkoutViewProps = {}) {
  const { user } = useAuth();

  const [workoutData, dispatchWorkoutData] = useReducer(
    workoutDataReducer,
    initialWorkoutDataState
  );
  const {
    userProfile,
    activeProgram,
    ongoingWorkout,
    stats: weeklyStats,
    suggestedTemplateIndex,
  } = workoutData;
  const history = useTrainingHistory(user?.email);
  const training = useTrainingSummary({
    email: user?.email,
    history,
    userProfile,
    activeProgram,
  });
  const [workoutSession, dispatchWorkoutSession] = useReducer(
    workoutSessionReducer,
    initialWorkoutSessionState
  );
  const {
    currentWorkout,
    selectedExercises,
    selectedExerciseForVideo,
    collapsedExercises,
    exerciseVideoData,
  } = workoutSession;
  const [{ seconds: restTimer, isResting, restDuration }, dispatchRest] =
    useReducer(restTimerReducer, {
      seconds: 0,
      isResting: false,
      restDuration: DEFAULT_REST_SECONDS,
    });
  const [workoutUi, dispatchWorkoutUi] = useReducer(
    workoutUiReducer,
    initialWorkoutUiState
  );
  const { setEdit: setEditState, replaceExercise: replaceExerciseDialogRoot } =
    workoutUi;
  const { editModePerSet, weightDraftBySet } = setEditState;
  const [elapsedTick, setElapsedTick] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoFetchIdRef = useRef(0);
  const didAutoResumeRef = useRef(false);
  const onOngoingStatusRef = useRef(onOngoingWorkoutStatusChange);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    onOngoingStatusRef.current = onOngoingWorkoutStatusChange;
  }, [onOngoingWorkoutStatusChange]);
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);
  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const {
    open: isVideoOpen,
    onOpen: onVideoOpen,
    onClose: onVideoClose,
  } = useDisclosure();
  const {
    open: isContinueOpen,
    onOpen: onContinueOpen,
    onClose: onContinueClose,
  } = useDisclosure();
  const {
    open: isFinishPromptOpen,
    onOpen: onFinishPromptOpen,
    onClose: onFinishPromptClose,
  } = useDisclosure();

  const panelBg = 'bg.panel';
  const homeBorder = useColorModeValue('gray.200', 'gray.600');
  const weekSummaryBg = useColorModeValue(
    'blue.50',
    'rgba(59, 130, 246, 0.16)'
  );
  const ongoingTint = useColorModeValue('orange.50', 'rgba(234, 88, 12, 0.2)');
  const suggestedTint = useColorModeValue(
    'blue.50',
    'rgba(59, 130, 246, 0.14)'
  );
  const setMetaFg = useColorModeValue('gray.700', 'gray.200');
  const secondaryTextFg = useColorModeValue('gray.600', 'gray.200');
  const tertiaryTextFg = useColorModeValue('gray.500', 'gray.300');
  const emphasisTextFg = useColorModeValue('gray.700', 'gray.200');
  const pageTitleMutedFg = useColorModeValue('gray.500', 'gray.400');
  const weekSummaryTitleFg = useColorModeValue('blue.700', 'blue.200');
  const ongoingHeadingFg = useColorModeValue('orange.800', 'orange.200');
  const ongoingSubFg = useColorModeValue('orange.600', 'orange.300');
  const accentPurpleHeadingFg = useColorModeValue('purple.700', 'purple.200');
  const accentPurpleSoftFg = useColorModeValue('purple.600', 'purple.300');
  const accentBlueSoftFg = useColorModeValue('blue.600', 'blue.300');

  const loadWeeklyStats = useCallback(async () => {
    if (!user?.email || !activeProgram) return;

    try {
      const weekStart = getWeekStartDate();
      const now = new Date();

      const weeklyWorkouts = await getUserWorkoutsByDateRange(
        user.email,
        Timestamp.fromDate(weekStart),
        Timestamp.fromDate(now)
      );

      const allRecentWorkouts = await getUserWorkoutsByDateRange(
        user.email,
        Timestamp.fromDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
        Timestamp.fromDate(now)
      );

      const completedWeeklyWorkouts = weeklyWorkouts.filter(w => w.completed);
      const completedRecentWorkouts = allRecentWorkouts.filter(
        w => w.completed
      );

      const templateCounts: Record<string, number> = {};
      for (const workout of completedWeeklyWorkouts) {
        if (workout.templateId) {
          templateCounts[workout.templateId] =
            (templateCounts[workout.templateId] || 0) + 1;
        }
      }

      let lastWorkoutDate: Date | null = null;
      let lastTemplateId: string | null = null;

      if (completedRecentWorkouts.length > 0) {
        const lastWorkout = completedRecentWorkouts[0];
        lastWorkoutDate = lastWorkout.date.toDate();
        lastTemplateId = lastWorkout.templateId || null;
      }

      const templateCount = activeProgram.templates.length;
      let nextSuggestedTemplateIndex = 0;

      if (templateCount > 0) {
        if (lastWorkoutDate && !isMoreThanWeekAgo(lastWorkoutDate)) {
          const lastTemplateIndex = activeProgram.templates.findIndex(
            (t, idx) => {
              const templateKey = t.id || `template-${idx}`;
              return templateKey === lastTemplateId;
            }
          );

          if (lastTemplateIndex !== -1) {
            nextSuggestedTemplateIndex =
              (lastTemplateIndex + 1) % templateCount;
          }
        }
      }

      dispatchWorkoutData({
        type: 'SET_WEEKLY_PLANNING',
        stats: {
          templateCounts,
          totalWorkouts: completedWeeklyWorkouts.length,
          lastWorkoutDate,
          lastTemplateId,
        },
        suggestedTemplateIndex: nextSuggestedTemplateIndex,
      });
    } catch (error) {
      console.error('Error loading weekly stats:', error);
    }
  }, [user?.email, activeProgram]);

  useEffect(() => {
    let cancelled = false;
    const loadUserProfile = async () => {
      if (user?.email) {
        try {
          const [profile, program, ongoing] = await Promise.all([
            getUser(user.email),
            getActiveWorkoutProgram(user.email),
            getUserOngoingWorkout(user.email),
          ]);
          if (cancelled) return;
          const resume = Boolean(ongoing) && !didAutoResumeRef.current;
          if (resume) didAutoResumeRef.current = true;
          dispatchWorkoutData({
            type: 'SET_PROFILE_DATA',
            userProfile: profile,
            activeProgram: program,
            ongoingWorkout: resume ? null : ongoing,
          });
          if (resume && ongoing) {
            dispatchCurrentWorkout(dispatchWorkoutSession, ongoing);
            onOngoingStatusRef.current?.(false);
          }
        } catch (error) {
          if (cancelled) return;
          console.error(
            'Error loading user profile or ongoing workout:',
            error
          );
          notificationService.loadingError();
        } finally {
          if (!cancelled) setSessionReady(true);
        }
      } else if (!cancelled) {
        setSessionReady(true);
      }
    };
    void loadUserProfile();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    void loadWeeklyStats();
  }, [loadWeeklyStats]);

  useEffect(() => {
    if (isResting && restTimer > 0) {
      timerRef.current = setTimeout(() => {
        dispatchRest({ type: 'tick' });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isResting, restTimer]);

  // Adopt the program's rest time when a workout starts or resumes.
  // Mid-workout +/- changes stay local: they are never written back to
  // template.restTime.
  const adoptedWorkoutIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentWorkout?.templateId || !activeProgram) return;
    if (adoptedWorkoutIdRef.current === currentWorkout.id) return;
    adoptedWorkoutIdRef.current = currentWorkout.id;

    const templateRest = findTemplateRestSeconds(
      activeProgram.templates,
      currentWorkout.templateId
    );
    dispatchRest({
      type: 'setRestDuration',
      seconds:
        restSecondsAfterSet({ restTime: templateRest, isLastSet: false }) ??
        DEFAULT_REST_SECONDS,
    });
  }, [currentWorkout, activeProgram]);

  const handleRestAdjust = (deltaSeconds: number) => {
    dispatchRest({ type: 'adjust', deltaSeconds });
  };

  useEffect(() => {
    if (!currentWorkout) return;
    const interval = setInterval(() => setElapsedTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [currentWorkout]);

  void elapsedTick;
  const workoutElapsedTime = currentWorkout
    ? Math.floor((Date.now() - currentWorkout.createdAt.toMillis()) / 1000)
    : 0;

  const startWorkout = async () => {
    if (!user?.email || !userProfile) return;

    // Safeguard: Don't start a new workout if one is already active
    if (currentWorkout) {
      notificationService.workoutAlreadyActive();
      return;
    }

    const workout: Omit<Workout, 'id'> = {
      userId: user.email,
      date: Timestamp.now(),
      exercises: [],
      completed: false,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    try {
      const workoutId = await createWorkout(workout);
      dispatchCurrentWorkout(dispatchWorkoutSession, {
        ...workout,
        id: workoutId,
      });
      notificationService.workoutStarted();
    } catch (error) {
      console.error('Error starting workout:', error);
      notificationService.startWorkoutError();
    }
  };

  const startWorkoutFromTemplate = async (
    template: WorkoutTemplate,
    templateIndex: number
  ) => {
    if (!user?.email || !userProfile) return;

    // Safeguard: Don't start a new workout if one is already active
    if (currentWorkout) {
      notificationService.workoutAlreadyActive();
      return;
    }

    // Use template.id if available, otherwise generate a consistent ID based on index
    const templateId = template.id || `template-${templateIndex}`;

    const workout: Omit<Workout, 'id'> = {
      userId: user.email,
      date: Timestamp.now(),
      exercises: [],
      completed: false,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      templateId,
    };

    try {
      const workoutId = await createWorkout(workout);
      const newWorkout = { ...workout, id: workoutId };
      dispatchCurrentWorkout(dispatchWorkoutSession, newWorkout);

      const templateExerciseResults = await Promise.all(
        template.exercises.map(async templateExercise => {
          const exercise = DEFAULT_EXERCISES_BY_ID.get(
            templateExercise.exerciseId
          );
          if (!exercise) return null;

          const stats = await getUserExerciseStats(user.email!, exercise.id);
          const measurementType = getExerciseMeasurementType(exercise);
          const targetWeight = resolvePreferredLoad(exercise, [
            templateExercise.targetWeight,
            stats?.lastWeight,
          ]);
          const targetReps = defaultRepsForType(
            measurementType,
            templateExercise.targetReps
          );

          const sets: ExerciseSet[] = Array.from(
            { length: templateExercise.targetSets },
            (_, i) => ({
              id: `${exercise.id}_set_${i + 1}`,
              reps: targetReps,
              weight: targetWeight,
              completed: false,
            })
          );

          return {
            exerciseId: exercise.id,
            exercise,
            targetWeight,
            sets,
          } satisfies WorkoutExercise;
        })
      );

      const newExercises = templateExerciseResults.filter(
        (exercise): exercise is WorkoutExercise => exercise !== null
      );

      const updatedWorkout = {
        ...newWorkout,
        exercises: newExercises,
      };

      await updateWorkout(workoutId, {
        exercises: updatedWorkout.exercises,
      });

      dispatchCurrentWorkout(dispatchWorkoutSession, updatedWorkout);

      notificationService.workoutStarted(template.name);
    } catch (error) {
      console.error('Error starting workout from template:', error);
      notificationService.startWorkoutError();
    }
  };

  const addExercisesToWorkout = async () => {
    if (!currentWorkout || !userProfile || selectedExercises.length === 0)
      return;

    const newExercises = await Promise.all(
      selectedExercises.map(async exercise => {
        const stats = await getUserExerciseStats(user!.email!, exercise.id);
        const measurementType = getExerciseMeasurementType(exercise);
        const targetWeight = resolvePreferredLoad(exercise, [
          stats?.lastWeight,
        ]);

        const sets: ExerciseSet[] = Array.from(
          { length: userProfile.defaultSets },
          (_, i) => ({
            id: `${exercise.id}_set_${i + 1}`,
            reps: defaultRepsForType(measurementType, userProfile.defaultReps),
            weight: targetWeight,
            completed: false,
          })
        );

        return {
          exerciseId: exercise.id,
          exercise,
          targetWeight,
          sets,
        } satisfies WorkoutExercise;
      })
    );

    const updatedWorkout = {
      ...currentWorkout,
      exercises: [...currentWorkout.exercises, ...newExercises],
    };

    try {
      await updateWorkout(currentWorkout.id, {
        exercises: updatedWorkout.exercises,
      });
      dispatchCurrentWorkout(dispatchWorkoutSession, updatedWorkout);
      dispatchWorkoutSession({
        type: 'SET_SELECTED_EXERCISES',
        exercises: [],
      });
      onClose();

      notificationService.exercisesAdded(selectedExercises.length);
    } catch (error) {
      console.error('Error adding exercises:', error);
      notificationService.addExercisesError();
    }
  };

  const updateSet = async (
    exerciseIndex: number,
    setIndex: number,
    updates: Partial<ExerciseSet>
  ) => {
    if (!currentWorkout) return;

    const updatedWorkout = { ...currentWorkout };
    const targetExercise = updatedWorkout.exercises[exerciseIndex];

    // Update the specific set
    updatedWorkout.exercises[exerciseIndex].sets[setIndex] = {
      ...updatedWorkout.exercises[exerciseIndex].sets[setIndex],
      ...updates,
    };

    // If weight is being updated, sync it across all exercises with the same exerciseId
    if (updates.weight !== undefined) {
      const exerciseId = targetExercise.exerciseId;
      const newWeight = updates.weight;

      // Find all exercises with the same exerciseId and update their corresponding sets
      updatedWorkout.exercises.forEach((exercise, exIndex) => {
        if (exercise.exerciseId === exerciseId && exIndex !== exerciseIndex) {
          // Update the same set index if it exists
          if (exercise.sets[setIndex]) {
            exercise.sets[setIndex] = {
              ...exercise.sets[setIndex],
              weight: newWeight,
            };
          }
        }
      });
    }

    try {
      // Clean exercises to remove undefined values (Firestore doesn't support undefined)
      const cleanExercises = updatedWorkout.exercises.map(exercise => {
        const cleanedExercise = { ...exercise };
        cleanedExercise.sets = cleanedExercise.sets.map(set => {
          const cleanSet: ExerciseSet = {
            id: set.id,
            reps: set.reps || 0,
            weight: set.weight || 0,
            completed: set.completed || false,
          };
          // Only add completedAt if it's defined
          if (set.completedAt) {
            cleanSet.completedAt = set.completedAt;
          }
          return cleanSet;
        });
        return cleanedExercise;
      });

      await updateWorkout(currentWorkout.id, {
        exercises: cleanExercises,
      });
      dispatchCurrentWorkout(dispatchWorkoutSession, {
        ...updatedWorkout,
        exercises: cleanExercises,
      });
    } catch (error) {
      console.error('Error updating set:', error);
    }
  };

  const checkEditMode = (exerciseIndex: number, setIndex: number) =>
    editModePerSet[getSetEditKey(exerciseIndex, setIndex)] || false;

  const toggleSetEditMode = (exerciseIndex: number, setIndex: number) => {
    const key = getSetEditKey(exerciseIndex, setIndex);
    const wasEditing = checkEditMode(exerciseIndex, setIndex);

    if (!wasEditing) {
      const set = currentWorkout?.exercises[exerciseIndex]?.sets[setIndex];
      patchSetEditState(dispatchWorkoutUi, prev => ({
        editModePerSet: { ...prev.editModePerSet, [key]: true },
        weightDraftBySet: set
          ? {
              ...prev.weightDraftBySet,
              [key]: String(set.weight ?? 0),
            }
          : prev.weightDraftBySet,
      }));
      return;
    }

    const draft = weightDraftBySet[key];
    if (draft !== undefined && currentWorkout) {
      const trimmed = draft.trim();
      if (trimmed === '') {
        void updateSet(exerciseIndex, setIndex, { weight: 0 });
      } else {
        const n = parseFloat(trimmed);
        if (!Number.isNaN(n)) {
          void updateSet(exerciseIndex, setIndex, { weight: n });
        }
      }
    }

    patchSetEditState(dispatchWorkoutUi, prev => {
      const nextWeightDraft = { ...prev.weightDraftBySet };
      delete nextWeightDraft[key];
      return {
        editModePerSet: { ...prev.editModePerSet, [key]: false },
        weightDraftBySet: nextWeightDraft,
      };
    });
  };

  const completeSet = async (exerciseIndex: number, setIndex: number) => {
    if (!currentWorkout) return;

    const exercise = currentWorkout.exercises[exerciseIndex];
    const set = exercise.sets[setIndex];
    const record = checkRecord(
      history.workouts,
      currentWorkout,
      exerciseIndex,
      setIndex
    );

    await updateSet(exerciseIndex, setIndex, {
      completed: true,
      completedAt: Timestamp.now(),
    });

    // Update exercise stats
    await updateExerciseStats(user!.email!, exercise.exerciseId, set.weight);

    if (record) {
      toaster.create({
        type: 'success',
        title: 'Uusi ennätys! 🎉',
        description: `${exercise.exercise.name}: ${formatResult(record.result, record.type)} (aiempi ${formatResult(record.previous, record.type)})`,
      });
    }

    // Check if all sets in this exercise are now completed
    const updatedExercise = {
      ...exercise,
      sets: exercise.sets.map((s, idx) =>
        idx === setIndex
          ? { ...s, completed: true, completedAt: Timestamp.now() }
          : s
      ),
    };

    // Auto-collapse if all sets are completed
    if (areAllSetsCompleted(updatedExercise)) {
      patchCollapsedExercises(dispatchWorkoutSession, prev =>
        new Set(prev).add(exercise.exerciseId)
      );
    }

    // Rest with the program's rest time; no rest after the last set of a
    // movement, and manual adjustments apply to the next rests.
    const isLastSet = updatedExercise.sets.every(s => s.completed);
    const restSeconds = restSecondsAfterSet({
      restTime: restDuration,
      isLastSet,
    });
    if (restSeconds !== null) {
      dispatchRest({ type: 'start', seconds: restSeconds });
    }

    notificationService.setCompleted(
      formatCompletedSet(
        set.reps,
        set.weight,
        getExerciseMeasurementType(exercise.exercise)
      )
    );

    // Check if entire workout is now completed and prompt to finish
    if (currentWorkout) {
      const updatedWorkout = {
        ...currentWorkout,
        exercises: currentWorkout.exercises.map((ex, idx) =>
          idx === exerciseIndex ? updatedExercise : ex
        ),
      };
      if (isWorkoutCompleted(updatedWorkout)) {
        // Small delay so the user sees the set marked as complete first
        setTimeout(() => {
          onFinishPromptOpen();
        }, 500);
      }
    }
  };

  const uncompleteSet = async (exerciseIndex: number, setIndex: number) => {
    if (!currentWorkout) return;

    const exercise = currentWorkout.exercises[exerciseIndex];

    await updateSet(exerciseIndex, setIndex, {
      completed: false,
      completedAt: undefined,
    });

    // Auto-expand exercise if it was collapsed (since it's no longer fully completed)
    const updatedExercise = {
      ...exercise,
      sets: exercise.sets.map((s, idx) =>
        idx === setIndex
          ? { ...s, completed: false, completedAt: undefined }
          : s
      ),
    };

    // If the exercise is no longer fully completed, remove it from collapsed exercises
    if (!areAllSetsCompleted(updatedExercise)) {
      patchCollapsedExercises(dispatchWorkoutSession, prev => {
        const newSet = new Set(prev);
        newSet.delete(exercise.exerciseId);
        return newSet;
      });
    }

    notificationService.setUncompleted();
  };

  const finishWorkout = async () => {
    if (!currentWorkout) return;

    try {
      await updateWorkout(currentWorkout.id, {
        completed: true,
        duration: Math.round(
          (Date.now() - currentWorkout.createdAt.toMillis()) / 60000
        ), // minutes
      });

      // Update template weights based on workout performance
      if (activeProgram && currentWorkout.exercises.length > 0) {
        try {
          const updatedTemplates = [...activeProgram.templates];
          let templatesUpdated = false;

          const templateExerciseIndexById = new Map<
            string,
            { templateIndex: number; exerciseIndex: number }[]
          >();
          updatedTemplates.forEach((template, templateIndex) => {
            template.exercises.forEach((templateExercise, exerciseIndex) => {
              const locations =
                templateExerciseIndexById.get(templateExercise.exerciseId) ??
                [];
              locations.push({ templateIndex, exerciseIndex });
              templateExerciseIndexById.set(
                templateExercise.exerciseId,
                locations
              );
            });
          });

          for (const workoutExercise of currentWorkout.exercises) {
            const optimalWeight = calculateOptimalTemplateWeight(
              workoutExercise.sets
            );

            if (optimalWeight <= 0) continue;

            const locations = templateExerciseIndexById.get(
              workoutExercise.exerciseId
            );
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

          // Save the updated program if any templates were modified
          if (templatesUpdated) {
            await updateWorkoutProgram(activeProgram.id, {
              templates: updatedTemplates,
            });

            // Update local state to reflect the changes
            patchAppData(dispatchWorkoutData, prev => ({
              ...prev,
              activeProgram: prev.activeProgram
                ? { ...prev.activeProgram, templates: updatedTemplates }
                : null,
            }));
          }
        } catch (templateError) {
          console.error('Error updating template weights:', templateError);
          // Don't show error to user as the main workout was saved successfully
        }
      }

      dispatchCurrentWorkout(dispatchWorkoutSession, null);
      dispatchRest({ type: 'reset' });

      void loadWeeklyStats();
      void history.reload();

      // Notify parent component that workout is finished (no more ongoing workout)
      if (onOngoingWorkoutStatusChange) {
        onOngoingWorkoutStatusChange(false);
      }

      notificationService.workoutFinished(!!activeProgram);
    } catch (error) {
      console.error('Error finishing workout:', error);
      notificationService.finishWorkoutError();
    }
  };

  // Helper function to toggle exercise collapse state
  const toggleExerciseCollapse = (exerciseId: string) => {
    patchCollapsedExercises(dispatchWorkoutSession, prev => {
      const newSet = new Set(prev);
      if (newSet.has(exerciseId)) {
        newSet.delete(exerciseId);
      } else {
        newSet.add(exerciseId);
      }
      return newSet;
    });
  };

  const showExerciseVideo = (exercise: Exercise) => {
    const fetchId = ++videoFetchIdRef.current;
    const catalogExercise = DEFAULT_EXERCISES_BY_ID.get(exercise.id);
    const exerciseForVideo: Exercise = {
      ...exercise,
      videoUrl: catalogExercise?.videoUrl || exercise.videoUrl,
    };
    dispatchWorkoutSession({
      type: 'SET_SELECTED_EXERCISE_FOR_VIDEO',
      exercise: exerciseForVideo,
    });
    dispatchWorkoutSession({
      type: 'SET_EXERCISE_VIDEO_DATA',
      data: EMPTY_EXERCISE_VIDEO,
    });
    onVideoOpen();

    const email = user?.email;
    if (
      !email ||
      exercise.equipment === 'kehonpaino' ||
      exercise.equipment === 'ei välineitä'
    ) {
      return;
    }

    void Promise.all([
      getUserExerciseStats(email, exercise.id),
      getExerciseProgressHistory(email, exercise.id, 10),
    ])
      .then(([stats, progress]) => {
        if (fetchId !== videoFetchIdRef.current) return;
        dispatchWorkoutSession({
          type: 'SET_EXERCISE_VIDEO_DATA',
          data: {
            stats: stats
              ? { lastWeight: stats.lastWeight, maxWeight: stats.maxWeight }
              : null,
            progress: progress || [],
          },
        });
      })
      .catch(err => console.error('Error fetching exercise stats:', err));
  };

  const handleVideoDialogRootClose = () => {
    videoFetchIdRef.current += 1;
    onVideoClose();
    dispatchWorkoutSession({
      type: 'SET_SELECTED_EXERCISE_FOR_VIDEO',
      exercise: null,
    });
    dispatchWorkoutSession({
      type: 'SET_EXERCISE_VIDEO_DATA',
      data: EMPTY_EXERCISE_VIDEO,
    });
  };

  const continueOngoingWorkout = () => {
    if (ongoingWorkout) {
      dispatchCurrentWorkout(dispatchWorkoutSession, ongoingWorkout);
      patchAppData(dispatchWorkoutData, prev => ({
        ...prev,
        ongoingWorkout: null,
      }));
      onContinueClose();

      // Notify parent component that ongoing workout is now active (clear notification)
      if (onOngoingWorkoutStatusChange) {
        onOngoingWorkoutStatusChange(false);
      }

      notificationService.workoutContinued();
    }
  };

  const discardOngoingWorkout = async () => {
    if (ongoingWorkout) {
      try {
        // Delete the ongoing workout completely
        await deleteWorkout(ongoingWorkout.id);

        patchAppData(dispatchWorkoutData, prev => ({
          ...prev,
          ongoingWorkout: null,
        }));
        onContinueClose();

        // Notify parent component that ongoing workout status has changed
        if (onOngoingWorkoutStatusChange) {
          onOngoingWorkoutStatusChange(false);
        }

        notificationService.workoutDiscarded();
      } catch (error) {
        console.error('Error discarding workout:', error);
        notificationService.discardWorkoutError();
      }
    }
  };

  const openReplaceExerciseDialogRoot = (exerciseIndex: number) => {
    if (!currentWorkout || !userProfile) return;

    const exercise = currentWorkout.exercises[exerciseIndex].exercise;

    setReplaceExerciseDialogRoot(dispatchWorkoutUi, {
      isOpen: true,
      exerciseIndex,
      exercise,
      suggestions: [],
      loading: false,
      selectedSuggestion: null,
      showReplaceOptions: false,
      mode: 'choice',
      searchTerm: '',
    });
  };

  const fetchAISuggestions = async () => {
    if (!currentWorkout || !userProfile) return;

    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      mode: 'ai',
      loading: true,
    }));

    try {
      const headers = await getAuthHeaders();
      const response = await fetch('/api/ai/suggest-exercises', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          exerciseToReplace: replaceExerciseDialogRoot.exercise,
          userProfile,
          allExercises: DEFAULT_EXERCISES.map(ex => ({
            id: ex.id,
            name: ex.name,
            muscle_groups: ex.muscle_groups,
            equipment: ex.equipment,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get exercise suggestions');
      }

      const result = await response.json();

      setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
        ...prev,
        suggestions: result.suggestions || [],
        loading: false,
      }));
    } catch (error) {
      console.error('Error getting exercise suggestions:', error);
      setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
        ...prev,
        loading: false,
      }));

      notificationService.exerciseSuggestionsError();
    }
  };

  const openManualSelection = () => {
    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      mode: 'manual',
      searchTerm: '',
    }));
  };

  const selectManualExercise = (exercise: Exercise) => {
    // Create a suggestion-like object for the manual selection
    const manualSuggestion = {
      exerciseId: exercise.id,
      name: exercise.name,
      reason: 'Manuaalisesti valittu',
      similarity: 100,
    };

    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      selectedSuggestion: manualSuggestion,
      showReplaceOptions: true,
    }));
  };

  const handleExerciseSelection = (suggestion: any) => {
    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      selectedSuggestion: suggestion,
      showReplaceOptions: true,
    }));
  };

  const replaceExercise = async (replaceInTemplate: boolean = false) => {
    if (
      !currentWorkout ||
      replaceExerciseDialogRoot.exerciseIndex === -1 ||
      !replaceExerciseDialogRoot.selectedSuggestion
    )
      return;

    const newExercise = DEFAULT_EXERCISES_BY_ID.get(
      replaceExerciseDialogRoot.selectedSuggestion.exerciseId
    );
    if (!newExercise) return;

    try {
      const exerciseIndex = replaceExerciseDialogRoot.exerciseIndex;
      const oldExercise = currentWorkout.exercises[exerciseIndex];

      // Save old exercise's weight to history before replacing (for when user switches back)
      const oldWeight = oldExercise.sets.reduce((max, set) => {
        const weight = set.weight || 0;
        return weight > 0 ? Math.max(max, weight) : max;
      }, oldExercise.targetWeight || 0);
      if (oldWeight > 0) {
        await saveExerciseWeight(
          user!.email!,
          oldExercise.exerciseId,
          oldWeight
        );
      }

      // Get user's last load for the new exercise; only reuse the old
      // exercise's stored value when both use the same measurement type.
      const stats = await getUserExerciseStats(user!.email!, newExercise.id);
      const newType = getExerciseMeasurementType(newExercise);
      const oldType = getExerciseMeasurementType(oldExercise.exercise);
      const targetWeight = resolvePreferredLoad(
        newExercise,
        newType === oldType
          ? [stats?.lastWeight, oldExercise.targetWeight]
          : [stats?.lastWeight]
      );

      // Create new sets with the same structure but for the new exercise
      const newSets: ExerciseSet[] = oldExercise.sets.map((set, setIndex) => {
        const setWeight = set.completed ? set.weight : targetWeight;
        const setReps = set.completed
          ? set.reps || 0
          : defaultRepsForType(newType, set.reps);

        const newSet: ExerciseSet = {
          id: `${newExercise.id}_set_${setIndex + 1}`,
          reps: setReps,
          weight: setWeight,
          completed: set.completed || false,
        };

        // Only add completedAt if it exists and is not undefined
        if (set.completedAt) {
          newSet.completedAt = set.completedAt;
        }

        return newSet;
      });

      const newWorkoutExercise: WorkoutExercise = {
        exerciseId: newExercise.id,
        exercise: newExercise,
        targetWeight,
        sets: newSets,
        notes: oldExercise.notes || '', // Ensure notes is never undefined
      };

      // Validate that no critical fields are undefined
      if (!newWorkoutExercise.exerciseId || !newWorkoutExercise.exercise) {
        throw new Error('Critical exercise data is missing');
      }

      const updatedWorkout = { ...currentWorkout };
      updatedWorkout.exercises[exerciseIndex] = newWorkoutExercise;

      // Final validation to ensure no undefined values exist in the entire exercises array
      const cleanExercises = updatedWorkout.exercises.map(exercise => {
        // Remove any undefined values from the exercise object
        const cleanedExercise = { ...exercise };
        if (cleanedExercise.notes === undefined) {
          cleanedExercise.notes = '';
        }
        if (cleanedExercise.targetWeight === undefined) {
          cleanedExercise.targetWeight = resolvePreferredLoad(
            cleanedExercise.exercise
          );
        }

        // Clean sets array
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

          // Only add completedAt if it's defined
          if (set.completedAt) {
            cleanSet.completedAt = set.completedAt;
          }

          return cleanSet;
        });

        return cleanedExercise;
      });

      await updateWorkout(currentWorkout.id, {
        exercises: cleanExercises,
      });

      // Update local state with cleaned exercises
      const cleanedWorkout = { ...updatedWorkout, exercises: cleanExercises };
      dispatchCurrentWorkout(dispatchWorkoutSession, cleanedWorkout);

      // If user chose to replace in template and there's an active program
      if (replaceInTemplate && activeProgram) {
        try {
          const updatedTemplates = [...activeProgram.templates];
          let templateUpdated = false;

          const oldExerciseLocations = new Map<number, number[]>();
          updatedTemplates.forEach((template, templateIndex) => {
            const indices: number[] = [];
            template.exercises.forEach((templateExercise, exerciseIndex) => {
              if (templateExercise.exerciseId === oldExercise.exerciseId) {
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
                exerciseId: newExercise.id,
              };
              templateUpdated = true;
            }
          }

          if (templateUpdated) {
            await updateWorkoutProgram(activeProgram.id, {
              templates: updatedTemplates,
            });

            // Update local state
            patchAppData(dispatchWorkoutData, prev => ({
              ...prev,
              activeProgram: prev.activeProgram
                ? { ...prev.activeProgram, templates: updatedTemplates }
                : null,
            }));

            notificationService.exerciseReplaced(
              oldExercise.exercise.name,
              newExercise.name,
              true
            );
          }
        } catch (templateError) {
          console.error('Error updating template:', templateError);
          // Still show success for workout replacement
          notificationService.exerciseReplaced(
            oldExercise.exercise.name,
            newExercise.name,
            true,
            true
          );
        }
      } else {
        notificationService.exerciseReplaced(
          oldExercise.exercise.name,
          newExercise.name,
          false
        );
      }

      setReplaceExerciseDialogRoot(
        dispatchWorkoutUi,
        closedReplaceExerciseState
      );
    } catch (error) {
      console.error('Error replacing exercise:', error);
      notificationService.replaceExerciseError();
    }
  };

  const closeReplaceExerciseDialogRoot = () => {
    setReplaceExerciseDialogRoot(dispatchWorkoutUi, closedReplaceExerciseState);
  };

  const goBackToSuggestions = () => {
    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      selectedSuggestion: null,
      showReplaceOptions: false,
    }));
  };

  const goBackToChoice = () => {
    setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
      ...prev,
      mode: 'choice',
      selectedSuggestion: null,
      showReplaceOptions: false,
      suggestions: [],
      searchTerm: '',
    }));
  };

  const handleWeightDraftChange = useCallback((key: string, value: string) => {
    patchSetEditState(dispatchWorkoutUi, prev => ({
      ...prev,
      weightDraftBySet: {
        ...prev.weightDraftBySet,
        [key]: value,
      },
    }));
  }, []);

  return {
    currentWorkout,
    sessionReady,
    homeScreenProps: {
      ongoingWorkout,
      activeProgram,
      weeklyStats,
      suggestedTemplateIndex,
      panelBg,
      homeBorder,
      weekSummaryBg,
      ongoingTint,
      suggestedTint,
      secondaryTextFg,
      tertiaryTextFg,
      emphasisTextFg,
      pageTitleMutedFg,
      weekSummaryTitleFg,
      ongoingHeadingFg,
      ongoingSubFg,
      onContinueOngoingWorkout: continueOngoingWorkout,
      onDiscardOngoingWorkout: discardOngoingWorkout,
      onStartWorkoutFromTemplate: startWorkoutFromTemplate,
      onStartWorkout: startWorkout,
      training: training.summary,
      onTogglePause: training.onTogglePause,
    },
    activeScreenProps: currentWorkout
      ? {
          currentWorkout,
          rest: {
            resting: isResting,
            seconds: restTimer,
            elapsed: workoutElapsedTime,
            onStop: () => dispatchRest({ type: 'stop' }),
            onAdjust: handleRestAdjust,
            stepSeconds: REST_ADJUST_STEP_SECONDS,
          },
          setEdit: {
            modes: editModePerSet,
            drafts: weightDraftBySet,
            checkEditMode,
            onToggleMode: toggleSetEditMode,
            onDraftChange: handleWeightDraftChange,
          },
          theme: {
            panelBg,
            homeBorder,
            tertiaryTextFg,
            secondaryTextFg,
            setMetaFg,
            emphasisTextFg,
            accentPurpleHeadingFg,
            accentPurpleSoftFg,
            accentBlueSoftFg,
            weekSummaryTitleFg,
            ongoingSubFg,
          },
          collapsedExercises,
          progression: Object.fromEntries(
            currentWorkout.exercises.flatMap(exercise => {
              const progression = progressionFor(
                history.workouts,
                exercise,
                currentWorkout.id
              );
              return progression ? [[exercise.exerciseId, progression]] : [];
            })
          ),
          onAddExercise: onOpen,
          onFinishWorkout: finishWorkout,
          onToggleExerciseCollapse: toggleExerciseCollapse,
          onOpenReplaceExercise: openReplaceExerciseDialogRoot,
          onShowExerciseVideo: showExerciseVideo,
          onUpdateSet: updateSet,
          onCompleteSet: completeSet,
          onUncompleteSet: uncompleteSet,
          dialogs: {
            open: {
              exercise: isOpen,
              video: isVideoOpen,
              continue: isContinueOpen,
              finish: isFinishPromptOpen,
            },
            theme: {
              secondaryTextFg,
              tertiaryTextFg,
              emphasisTextFg,
              accentPurpleHeadingFg,
              accentPurpleSoftFg,
              accentBlueSoftFg,
              weekSummaryTitleFg,
              ongoingSubFg,
            },
            exerciseDialog: {
              selectedExercises,
              onClose,
              onToggleExercise: (exercise: Exercise) => {
                dispatchWorkoutSession({
                  type: 'TOGGLE_SELECTED_EXERCISE',
                  exercise,
                });
              },
              onAddExercises: addExercisesToWorkout,
            },
            videoDialog: {
              onClose: handleVideoDialogRootClose,
              exercise: selectedExerciseForVideo,
              videoData: exerciseVideoData,
            },
            continueDialog: {
              onClose: onContinueClose,
              ongoingWorkout,
              onContinue: continueOngoingWorkout,
              onDiscard: discardOngoingWorkout,
            },
            replaceDialog: {
              state: replaceExerciseDialogRoot,
              activeProgram,
              onClose: closeReplaceExerciseDialogRoot,
              onFetchAISuggestions: fetchAISuggestions,
              onOpenManualSelection: openManualSelection,
              onSearchTermChange: (searchTerm: string) =>
                setReplaceExerciseDialogRoot(dispatchWorkoutUi, prev => ({
                  ...prev,
                  searchTerm,
                })),
              onSelectManualExercise: selectManualExercise,
              onSelectSuggestion: handleExerciseSelection,
              onReplaceExercise: replaceExercise,
              onGoBackToSuggestions: goBackToSuggestions,
              onGoBackToChoice: goBackToChoice,
            },
            finishDialog: {
              onClose: onFinishPromptClose,
              onFinish: finishWorkout,
            },
          },
        }
      : null,
  };
}
