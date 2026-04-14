'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  IconButton,
  Badge,
  useDisclosure,
  SimpleGrid,
  Icon,
  Flex,
} from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ProgressCircleRoot } from '@/components/ui/progress-circle';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@chakra-ui/react';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Play,
  Check,
  X,
  Video,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Edit,
  Search,
  Sparkles,
  List,
  Dumbbell,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AIWeeklyCheckIn from './AIWeeklyCheckIn';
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
  User,
  WorkoutProgram,
  WorkoutTemplate,
  translateMuscleGroup,
} from '@/types';
import { Timestamp } from 'firebase/firestore';
import { ExerciseVideoEmbed } from '@/components/ExerciseVideoEmbed';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  PageHeading,
  PAGE_CONTAINER_PROPS,
} from '@/components/ui/page-heading';
import { motion } from 'framer-motion';

// Helper function to calculate optimal template weight from workout data
const calculateOptimalTemplateWeight = (sets: ExerciseSet[]): number => {
  const completedSets = sets.filter(set => set.completed);
  if (completedSets.length === 0) return 0;

  // Find the highest weight used that was completed successfully
  const maxCompletedWeight = Math.max(...completedSets.map(set => set.weight));

  // Use the max completed weight as the new template weight
  return maxCompletedWeight;
};

// Helper function to get the start of the current week (Monday at 00:00:00)
const getWeekStartDate = (): Date => {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Monday is start
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - daysToSubtract);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
};

// Helper function to check if a date is more than 7 days ago (ignoring time)
const isMoreThanWeekAgo = (date: Date): boolean => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const compareDate = new Date(date);
  compareDate.setHours(0, 0, 0, 0);
  const diffDays = Math.floor(
    (now.getTime() - compareDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays > 7;
};

// Interface for weekly workout stats
interface WeeklyWorkoutStats {
  templateCounts: Record<string, number>; // templateId -> count
  totalWorkouts: number;
  lastWorkoutDate: Date | null;
  lastTemplateId: string | null;
}

interface WorkoutViewProps {
  onOngoingWorkoutStatusChange?: (hasOngoing: boolean) => void;
}

export default function WorkoutView({
  onOngoingWorkoutStatusChange,
}: WorkoutViewProps = {}) {
  const { user } = useAuth();

  const [currentWorkout, setCurrentWorkout] = useState<Workout | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [activeProgram, setActiveProgram] = useState<WorkoutProgram | null>(
    null
  );
  const [,] = useState<WorkoutTemplate | null>(null);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [,] = useState(true);
  const [restTimer, setRestTimer] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [selectedExerciseForVideo, setSelectedExerciseForVideo] =
    useState<Exercise | null>(null);
  const [ongoingWorkout, setOngoingWorkout] = useState<Workout | null>(null);
  const [collapsedExercises, setCollapsedExercises] = useState<Set<string>>(
    new Set()
  );
  const [editModePerSet, setEditModePerSet] = useState<Record<string, boolean>>(
    {}
  );
  const [weightDraftBySet, setWeightDraftBySet] = useState<
    Record<string, string>
  >({});
  const [workoutElapsedTime, setWorkoutElapsedTime] = useState(0);
  const [replaceExerciseDialogRoot, setReplaceExerciseDialogRoot] = useState<{
    isOpen: boolean;
    exerciseIndex: number;
    exercise: Exercise;
    suggestions: any[];
    loading: boolean;
    selectedSuggestion: any | null;
    showReplaceOptions: boolean;
    mode: 'choice' | 'ai' | 'manual';
    searchTerm: string;
  }>({
    isOpen: false,
    exerciseIndex: -1,
    exercise: {} as Exercise,
    suggestions: [],
    loading: false,
    selectedSuggestion: null,
    showReplaceOptions: false,
    mode: 'choice',
    searchTerm: '',
  });
  const [weeklyStats, setWeeklyStats] = useState<WeeklyWorkoutStats>({
    templateCounts: {},
    totalWorkouts: 0,
    lastWorkoutDate: null,
    lastTemplateId: null,
  });
  const [suggestedTemplateIndex, setSuggestedTemplateIndex] =
    useState<number>(0);
  const [statsRefreshTrigger, setStatsRefreshTrigger] = useState<number>(0);
  const [exerciseVideoStats, setExerciseVideoStats] = useState<{
    lastWeight: number;
    maxWeight: number;
  } | null>(null);
  const [exerciseVideoProgress, setExerciseVideoProgress] = useState<
    { date: Timestamp; maxWeight: number }[]
  >([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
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

  useEffect(() => {
    const loadUserProfile = async () => {
      if (user?.email) {
        try {
          const [profile, program, ongoing] = await Promise.all([
            getUser(user.email),
            getActiveWorkoutProgram(user.email),
            getUserOngoingWorkout(user.email),
          ]);
          if (profile) {
            setUserProfile(profile);
          }
          if (program) {
            setActiveProgram(program);
          }
          if (ongoing) {
            setOngoingWorkout(ongoing);
          }
        } catch (error) {
          console.error(
            'Error loading user profile or ongoing workout:',
            error
          );
          notificationService.loadingError();
        }
      }
    };
    loadUserProfile();
  }, [user]);

  // Fetch weight history when exercise video dialog opens
  useEffect(() => {
    if (
      isVideoOpen &&
      selectedExerciseForVideo &&
      user?.email &&
      selectedExerciseForVideo.equipment !== 'kehonpaino' &&
      selectedExerciseForVideo.equipment !== 'ei välineitä'
    ) {
      let cancelled = false;
      setExerciseVideoStats(null);
      setExerciseVideoProgress([]);
      Promise.all([
        getUserExerciseStats(user.email, selectedExerciseForVideo.id),
        getExerciseProgressHistory(user.email, selectedExerciseForVideo.id, 10),
      ])
        .then(([stats, progress]) => {
          if (!cancelled) {
            setExerciseVideoStats(
              stats
                ? { lastWeight: stats.lastWeight, maxWeight: stats.maxWeight }
                : null
            );
            setExerciseVideoProgress(progress || []);
          }
        })
        .catch(err => console.error('Error fetching exercise stats:', err));
      return () => {
        cancelled = true;
      };
    } else if (!isVideoOpen) {
      setExerciseVideoStats(null);
      setExerciseVideoProgress([]);
    }
  }, [
    isVideoOpen,
    selectedExerciseForVideo?.id,
    selectedExerciseForVideo?.equipment,
    user?.email,
  ]);

  // Load weekly workout stats and determine suggested next workout
  useEffect(() => {
    const loadWeeklyStats = async () => {
      if (!user?.email || !activeProgram) return;

      try {
        const weekStart = getWeekStartDate();
        const now = new Date();

        // Get workouts from this week
        const weeklyWorkouts = await getUserWorkoutsByDateRange(
          user.email,
          Timestamp.fromDate(weekStart),
          Timestamp.fromDate(now)
        );

        // Get the most recent completed workout (to determine cycling)
        const allRecentWorkouts = await getUserWorkoutsByDateRange(
          user.email,
          Timestamp.fromDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)), // Last 30 days
          Timestamp.fromDate(now)
        );

        // Filter to only completed workouts
        const completedWeeklyWorkouts = weeklyWorkouts.filter(w => w.completed);
        const completedRecentWorkouts = allRecentWorkouts.filter(
          w => w.completed
        );

        // Calculate template counts for this week
        const templateCounts: Record<string, number> = {};
        for (const workout of completedWeeklyWorkouts) {
          if (workout.templateId) {
            templateCounts[workout.templateId] =
              (templateCounts[workout.templateId] || 0) + 1;
          }
        }

        // Find the last workout and its template
        let lastWorkoutDate: Date | null = null;
        let lastTemplateId: string | null = null;

        if (completedRecentWorkouts.length > 0) {
          const lastWorkout = completedRecentWorkouts[0]; // Already sorted desc
          lastWorkoutDate = lastWorkout.date.toDate();
          lastTemplateId = lastWorkout.templateId || null;
        }

        setWeeklyStats({
          templateCounts,
          totalWorkouts: completedWeeklyWorkouts.length,
          lastWorkoutDate,
          lastTemplateId,
        });

        // Determine next suggested workout
        const templateCount = activeProgram.templates.length;
        if (templateCount === 0) {
          setSuggestedTemplateIndex(0);
          return;
        }

        // If last workout was more than a week ago, start from 1
        if (!lastWorkoutDate || isMoreThanWeekAgo(lastWorkoutDate)) {
          setSuggestedTemplateIndex(0);
          return;
        }

        // Find the index of the last template used
        // Match by template.id or by generated template-{index} ID
        const lastTemplateIndex = activeProgram.templates.findIndex(
          (t, idx) => {
            const templateKey = t.id || `template-${idx}`;
            return templateKey === lastTemplateId;
          }
        );

        if (lastTemplateIndex === -1) {
          // Last workout wasn't from a template, suggest first
          setSuggestedTemplateIndex(0);
        } else {
          // Cycle to next template
          const nextIndex = (lastTemplateIndex + 1) % templateCount;
          setSuggestedTemplateIndex(nextIndex);
        }
      } catch (error) {
        console.error('Error loading weekly stats:', error);
      }
    };

    loadWeeklyStats();
  }, [user?.email, activeProgram, statsRefreshTrigger]);

  useEffect(() => {
    if (isResting && restTimer > 0) {
      timerRef.current = setTimeout(() => {
        setRestTimer(restTimer - 1);
      }, 1000);
    } else if (restTimer === 0) {
      setIsResting(false);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isResting, restTimer]);

  // Workout duration timer
  useEffect(() => {
    if (currentWorkout) {
      const updateElapsedTime = () => {
        const elapsed = Math.floor(
          (Date.now() - currentWorkout.createdAt.toMillis()) / 1000
        );
        setWorkoutElapsedTime(elapsed);
      };

      // Update immediately
      updateElapsedTime();

      // Update every second
      const interval = setInterval(updateElapsedTime, 1000);

      return () => clearInterval(interval);
    } else {
      setWorkoutElapsedTime(0);
    }
  }, [currentWorkout]);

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
      setCurrentWorkout({ ...workout, id: workoutId });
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
      setCurrentWorkout(newWorkout);

      // Add exercises from template
      const newExercises: WorkoutExercise[] = [];

      for (const templateExercise of template.exercises) {
        const exercise = DEFAULT_EXERCISES.find(
          ex => ex.id === templateExercise.exerciseId
        );
        if (!exercise) continue;

        // Get user's last weight for this exercise
        const stats = await getUserExerciseStats(user.email, exercise.id);
        const targetWeight =
          templateExercise.targetWeight || stats?.lastWeight || 20;

        const sets: ExerciseSet[] = [];
        for (let i = 0; i < templateExercise.targetSets; i++) {
          sets.push({
            id: `${exercise.id}_set_${i + 1}`,
            reps: templateExercise.targetReps,
            weight: targetWeight,
            completed: false,
          });
        }

        newExercises.push({
          exerciseId: exercise.id,
          exercise,
          targetWeight,
          sets,
        });
      }

      const updatedWorkout = {
        ...newWorkout,
        exercises: newExercises,
      };

      await updateWorkout(workoutId, {
        exercises: updatedWorkout.exercises,
      });

      setCurrentWorkout(updatedWorkout);

      notificationService.workoutStarted(template.name);
    } catch (error) {
      console.error('Error starting workout from template:', error);
      notificationService.startWorkoutError();
    }
  };

  const addExercisesToWorkout = async () => {
    if (!currentWorkout || !userProfile || selectedExercises.length === 0)
      return;

    const newExercises: WorkoutExercise[] = [];

    for (const exercise of selectedExercises) {
      // Get user's last weight for this exercise
      const stats = await getUserExerciseStats(user!.email!, exercise.id);
      const targetWeight = stats?.lastWeight || 20; // Default 20kg

      const sets: ExerciseSet[] = [];
      for (let i = 0; i < userProfile.defaultSets; i++) {
        sets.push({
          id: `${exercise.id}_set_${i + 1}`,
          reps: userProfile.defaultReps,
          weight: targetWeight,
          completed: false,
        });
      }

      newExercises.push({
        exerciseId: exercise.id,
        exercise,
        targetWeight,
        sets,
      });
    }

    const updatedWorkout = {
      ...currentWorkout,
      exercises: [...currentWorkout.exercises, ...newExercises],
    };

    try {
      await updateWorkout(currentWorkout.id, {
        exercises: updatedWorkout.exercises,
      });
      setCurrentWorkout(updatedWorkout);
      setSelectedExercises([]);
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
      setCurrentWorkout({ ...updatedWorkout, exercises: cleanExercises });
    } catch (error) {
      console.error('Error updating set:', error);
    }
  };

  const getSetEditKey = (exerciseIndex: number, setIndex: number) =>
    `${exerciseIndex}-${setIndex}`;

  const isSetInEditMode = (exerciseIndex: number, setIndex: number) =>
    editModePerSet[getSetEditKey(exerciseIndex, setIndex)] || false;

  const toggleSetEditMode = (exerciseIndex: number, setIndex: number) => {
    const key = getSetEditKey(exerciseIndex, setIndex);
    const wasEditing = isSetInEditMode(exerciseIndex, setIndex);

    if (!wasEditing) {
      const set = currentWorkout?.exercises[exerciseIndex]?.sets[setIndex];
      if (set) {
        setWeightDraftBySet(prev => ({
          ...prev,
          [key]: String(set.weight ?? 0),
        }));
      }
    } else {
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
      setWeightDraftBySet(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }

    setEditModePerSet(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const completeSet = async (exerciseIndex: number, setIndex: number) => {
    if (!currentWorkout) return;

    const exercise = currentWorkout.exercises[exerciseIndex];
    const set = exercise.sets[setIndex];

    await updateSet(exerciseIndex, setIndex, {
      completed: true,
      completedAt: Timestamp.now(),
    });

    // Update exercise stats
    await updateExerciseStats(user!.email!, exercise.exerciseId, set.weight);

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
      setCollapsedExercises(prev => new Set(prev).add(exercise.exerciseId));
    }

    // Start rest timer
    setRestTimer(90); // 90 seconds default rest
    setIsResting(true);

    notificationService.setCompleted(set.reps, set.weight);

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
      setCollapsedExercises(prev => {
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

          // For each exercise in the workout, find and update corresponding template
          for (const workoutExercise of currentWorkout.exercises) {
            const optimalWeight = calculateOptimalTemplateWeight(
              workoutExercise.sets
            );

            if (optimalWeight > 0) {
              // Find the template that contains this exercise
              for (const template of updatedTemplates) {
                const templateExerciseIndex = template.exercises.findIndex(
                  ex => ex.exerciseId === workoutExercise.exerciseId
                );

                if (templateExerciseIndex !== -1) {
                  const currentTemplateWeight =
                    template.exercises[templateExerciseIndex].targetWeight || 0;

                  // Only update if the new weight is different and reasonable
                  if (Math.abs(optimalWeight - currentTemplateWeight) >= 2.5) {
                    template.exercises[templateExerciseIndex].targetWeight =
                      optimalWeight;
                    templatesUpdated = true;
                  }
                }
              }
            }
          }

          // Save the updated program if any templates were modified
          if (templatesUpdated) {
            await updateWorkoutProgram(activeProgram.id, {
              templates: updatedTemplates,
            });

            // Update local state to reflect the changes
            setActiveProgram(prev =>
              prev ? { ...prev, templates: updatedTemplates } : null
            );
          }
        } catch (templateError) {
          console.error('Error updating template weights:', templateError);
          // Don't show error to user as the main workout was saved successfully
        }
      }

      setCurrentWorkout(null);
      setIsResting(false);
      setRestTimer(0);

      // Refresh weekly stats after completing a workout
      setStatsRefreshTrigger(prev => prev + 1);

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

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatWorkoutDuration = (totalSeconds: number): string => {
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Helper function to check if all sets in an exercise are completed
  const areAllSetsCompleted = (exercise: WorkoutExercise): boolean => {
    return (
      exercise.sets.length > 0 && exercise.sets.every(set => set.completed)
    );
  };

  // Helper function to check if all exercises in the workout are completed
  const isWorkoutCompleted = (workout: Workout): boolean => {
    return (
      workout.exercises.length > 0 &&
      workout.exercises.every(exercise => areAllSetsCompleted(exercise))
    );
  };

  // Helper function to toggle exercise collapse state
  const toggleExerciseCollapse = (exerciseId: string) => {
    setCollapsedExercises(prev => {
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
    setSelectedExerciseForVideo(exercise);
    onVideoOpen();
  };

  const handleVideoDialogRootClose = () => {
    onVideoClose();
    setSelectedExerciseForVideo(null);
  };

  const continueOngoingWorkout = () => {
    if (ongoingWorkout) {
      setCurrentWorkout(ongoingWorkout);
      setOngoingWorkout(null);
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

        setOngoingWorkout(null);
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

    setReplaceExerciseDialogRoot({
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

    setReplaceExerciseDialogRoot(prev => ({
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

      setReplaceExerciseDialogRoot(prev => ({
        ...prev,
        suggestions: result.suggestions || [],
        loading: false,
      }));
    } catch (error) {
      console.error('Error getting exercise suggestions:', error);
      setReplaceExerciseDialogRoot(prev => ({
        ...prev,
        loading: false,
      }));

      notificationService.exerciseSuggestionsError();
    }
  };

  const openManualSelection = () => {
    setReplaceExerciseDialogRoot(prev => ({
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

    setReplaceExerciseDialogRoot(prev => ({
      ...prev,
      selectedSuggestion: manualSuggestion,
      showReplaceOptions: true,
    }));
  };

  const handleExerciseSelection = (suggestion: any) => {
    setReplaceExerciseDialogRoot(prev => ({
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

    const newExercise = DEFAULT_EXERCISES.find(
      ex => ex.id === replaceExerciseDialogRoot.selectedSuggestion.exerciseId
    );
    if (!newExercise) return;

    try {
      const exerciseIndex = replaceExerciseDialogRoot.exerciseIndex;
      const oldExercise = currentWorkout.exercises[exerciseIndex];

      // Save old exercise's weight to history before replacing (for when user switches back)
      const oldWeight =
        oldExercise.targetWeight ||
        Math.max(
          0,
          ...oldExercise.sets.map(s => s.weight || 0).filter(w => w > 0)
        );
      if (oldWeight > 0) {
        await saveExerciseWeight(
          user!.email!,
          oldExercise.exerciseId,
          oldWeight
        );
      }

      // Get user's last weight for the new exercise or use the old exercise's weight
      const stats = await getUserExerciseStats(user!.email!, newExercise.id);
      const targetWeight = stats?.lastWeight || oldExercise.targetWeight || 20;

      // Create new sets with the same structure but for the new exercise
      const newSets: ExerciseSet[] = oldExercise.sets.map((set, setIndex) => {
        const setWeight = set.completed ? set.weight : targetWeight || 20;

        const newSet: ExerciseSet = {
          id: `${newExercise.id}_set_${setIndex + 1}`,
          reps: set.reps || 0,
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
        targetWeight: targetWeight || 20,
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
          cleanedExercise.targetWeight = 20;
        }

        // Clean sets array
        cleanedExercise.sets = cleanedExercise.sets.map(set => {
          const cleanSet: ExerciseSet = {
            id: set.id,
            reps: set.reps || 0,
            weight: set.weight || 20,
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
      setCurrentWorkout(cleanedWorkout);

      // If user chose to replace in template and there's an active program
      if (replaceInTemplate && activeProgram) {
        try {
          const updatedTemplates = [...activeProgram.templates];
          let templateUpdated = false;

          // Find and update the exercise in all templates
          for (const template of updatedTemplates) {
            const exerciseIndex = template.exercises.findIndex(
              ex => ex.exerciseId === oldExercise.exerciseId
            );

            if (exerciseIndex !== -1) {
              template.exercises[exerciseIndex] = {
                ...template.exercises[exerciseIndex],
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
            setActiveProgram(prev =>
              prev ? { ...prev, templates: updatedTemplates } : null
            );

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

      setReplaceExerciseDialogRoot({
        isOpen: false,
        exerciseIndex: -1,
        exercise: {} as Exercise,
        suggestions: [],
        loading: false,
        selectedSuggestion: null,
        showReplaceOptions: false,
        mode: 'choice',
        searchTerm: '',
      });
    } catch (error) {
      console.error('Error replacing exercise:', error);
      notificationService.replaceExerciseError();
    }
  };

  const closeReplaceExerciseDialogRoot = () => {
    setReplaceExerciseDialogRoot({
      isOpen: false,
      exerciseIndex: -1,
      exercise: {} as Exercise,
      suggestions: [],
      loading: false,
      selectedSuggestion: null,
      showReplaceOptions: false,
      mode: 'choice',
      searchTerm: '',
    });
  };

  const goBackToSuggestions = () => {
    setReplaceExerciseDialogRoot(prev => ({
      ...prev,
      selectedSuggestion: null,
      showReplaceOptions: false,
    }));
  };

  const goBackToChoice = () => {
    setReplaceExerciseDialogRoot(prev => ({
      ...prev,
      mode: 'choice',
      selectedSuggestion: null,
      showReplaceOptions: false,
      suggestions: [],
      searchTerm: '',
    }));
  };

  if (!currentWorkout) {
    return (
      <Container {...PAGE_CONTAINER_PROPS}>
        <VStack gap={8}>
          <PageHeading icon={Dumbbell}>Treeni</PageHeading>

          {/* AI Weekly Check-in */}
          <AIWeeklyCheckIn onCheckInComplete={() => {}} />

          {/* Ongoing Workout Card - Show prominently if there's an ongoing workout */}
          {ongoingWorkout && (
            <Card.Root
              bg={ongoingTint}
              borderColor="orange.300"
              borderWidth={2}
              rounded="xl"
              boxShadow="sm"
            >
              <Card.Header>
                <VStack gap={2} align="center">
                  <Badge colorPalette="orange" size="lg" px={3} py={1}>
                    🏋️ KESKENERÄINEN TREENI
                  </Badge>
                  <Heading size="md" color={ongoingHeadingFg}>
                    Jatka keskeytettyä treeniä
                  </Heading>
                  <Text fontSize="sm" color={ongoingSubFg}>
                    Aloitettu:{' '}
                    {new Date(ongoingWorkout.date.toDate()).toLocaleDateString(
                      'fi-FI'
                    )}{' '}
                    {new Date(ongoingWorkout.date.toDate()).toLocaleTimeString(
                      'fi-FI',
                      { hour: '2-digit', minute: '2-digit' }
                    )}
                  </Text>
                </VStack>
              </Card.Header>
              <Card.Body>
                <VStack gap={4}>
                  <HStack gap={4} w="full" justify="center">
                    <Button
                      colorPalette="orange"
                      size="lg"
                      onClick={continueOngoingWorkout}
                    >
                      <Play size={20} />
                      Jatka treeniä
                    </Button>
                    <Button
                      variant="outline"
                      colorPalette="gray"
                      size="lg"
                      onClick={discardOngoingWorkout}
                    >
                      Hylkää treeni
                    </Button>
                  </HStack>
                </VStack>
              </Card.Body>
            </Card.Root>
          )}

          {activeProgram && activeProgram.templates.length > 0 ? (
            <Card.Root
              opacity={ongoingWorkout ? 0.7 : 1}
              w="full"
              bg={panelBg}
              borderWidth="1px"
              borderColor={homeBorder}
              rounded="xl"
              boxShadow="sm"
            >
              <Card.Header py={{ base: 6, md: 8 }}>
                <VStack gap={4} align="center" maxW="none">
                  <Heading
                    size={{ base: 'lg', md: 'xl' }}
                    color={ongoingWorkout ? pageTitleMutedFg : emphasisTextFg}
                    textAlign="center"
                  >
                    {ongoingWorkout
                      ? 'Tai aloita uusi treeni ohjelmasta'
                      : 'Valitse treeni ohjelmasta'}
                  </Heading>
                  <Text
                    fontSize={{ base: 'md', md: 'lg' }}
                    color={secondaryTextFg}
                    textAlign="center"
                  >
                    {activeProgram.name}
                  </Text>

                  {/* Weekly stats display */}
                  <Box
                    bg={weekSummaryBg}
                    borderRadius="lg"
                    p={3}
                    w="full"
                    maxW="md"
                  >
                    <VStack gap={2}>
                      <Text
                        fontSize="sm"
                        fontWeight="medium"
                        color={weekSummaryTitleFg}
                      >
                        📊 Tällä viikolla
                      </Text>
                      <HStack gap={4} justify="center" flexWrap="wrap">
                        {activeProgram.templates.map((template, idx) => {
                          const templateKey = template.id || `template-${idx}`;
                          const count =
                            weeklyStats.templateCounts[templateKey] || 0;
                          return (
                            <HStack key={templateKey} gap={1}>
                              <Text fontSize="xs" color={secondaryTextFg}>
                                {template.name}:
                              </Text>
                              <Badge
                                colorPalette={count > 0 ? 'green' : 'gray'}
                                size="sm"
                              >
                                {count}x
                              </Badge>
                            </HStack>
                          );
                        })}
                      </HStack>
                      <Text fontSize="xs" color={tertiaryTextFg}>
                        Yhteensä: {weeklyStats.totalWorkouts} treeniä
                      </Text>
                    </VStack>
                  </Box>

                  {ongoingWorkout && (
                    <Text
                      fontSize="sm"
                      color={ongoingSubFg}
                      fontWeight="medium"
                      textAlign="center"
                    >
                      ⚠️ Huom: Aloittamalla uuden treenin hylkäät keskeneräisen
                    </Text>
                  )}
                </VStack>
              </Card.Header>
              <Card.Body>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                  {activeProgram.templates.map((template, index) => {
                    const isSuggested =
                      index === suggestedTemplateIndex && !ongoingWorkout;
                    const templateKey = template.id || `template-${index}`;
                    const weekCount =
                      weeklyStats.templateCounts[templateKey] || 0;
                    return (
                      <Card.Root
                        key={`${activeProgram.id}-${templateKey}`}
                        variant="outline"
                        cursor="pointer"
                        borderWidth={isSuggested ? '2px' : '1px'}
                        borderColor={isSuggested ? 'blue.500' : homeBorder}
                        bg={isSuggested ? suggestedTint : panelBg}
                        position="relative"
                        rounded="lg"
                        boxShadow="xs"
                      >
                        {isSuggested && (
                          <Badge
                            colorPalette="blue"
                            position="absolute"
                            top="-10px"
                            left="50%"
                            transform="translateX(-50%)"
                            px={3}
                            py={1}
                            borderRadius="full"
                            fontSize="xs"
                            fontWeight="bold"
                          >
                            👉 Seuraava treeni
                          </Badge>
                        )}
                        <Card.Body pt={isSuggested ? 5 : undefined}>
                          <VStack gap={3} h="full">
                            <VStack gap={1} textAlign="center">
                              <Heading size="sm">{template.name}</Heading>
                              <HStack gap={2}>
                                <Text fontSize="xs" color={tertiaryTextFg}>
                                  {template.exercises.length} liikettä
                                </Text>
                                {weekCount > 0 && (
                                  <Badge colorPalette="green" size="sm">
                                    ✓ {weekCount}x tällä viikolla
                                  </Badge>
                                )}
                              </HStack>
                            </VStack>

                            <VStack gap={1} align="start" w="full" flex="1">
                              {template.exercises.map(
                                (exercise, exerciseIndex) => {
                                  const exerciseName =
                                    DEFAULT_EXERCISES.find(
                                      ex => ex.id === exercise.exerciseId
                                    )?.name || exercise.exerciseId;
                                  return (
                                    <Text
                                      key={`${templateKey}-${exercise.exerciseId}-${exerciseIndex}`}
                                      fontSize="xs"
                                      color={secondaryTextFg}
                                    >
                                      {exerciseName} - {exercise.targetSets}x
                                      {exercise.targetReps}
                                    </Text>
                                  );
                                }
                              )}
                            </VStack>

                            <Button
                              colorPalette="blue"
                              size="sm"
                              w="full"
                              onClick={() =>
                                startWorkoutFromTemplate(template, index)
                              }
                            >
                              <Play size={16} />
                              Aloita treeni
                            </Button>
                          </VStack>
                        </Card.Body>
                      </Card.Root>
                    );
                  })}
                </SimpleGrid>

                <Separator my={6} />

                <VStack gap={3}>
                  <Text fontSize="sm" color={secondaryTextFg}>
                    {ongoingWorkout
                      ? 'Tai aloita tyhjä treeni'
                      : 'Tai aloita tyhjä treeni'}
                  </Text>
                  <Button
                    variant="outline"
                    onClick={startWorkout}
                    colorPalette={ongoingWorkout ? 'gray' : 'blue'}
                  >
                    <Play size={16} />
                    Aloita tyhjä treeni
                  </Button>
                  {ongoingWorkout && (
                    <Text fontSize="xs" color={ongoingSubFg} textAlign="center">
                      ⚠️ Hylkää keskeneräinen treeni aloittaaksesi uuden
                    </Text>
                  )}
                </VStack>
              </Card.Body>
            </Card.Root>
          ) : (
            <Card.Root
              textAlign="center"
              p={8}
              opacity={ongoingWorkout ? 0.7 : 1}
              bg={panelBg}
              borderWidth="1px"
              borderColor={homeBorder}
              rounded="xl"
              boxShadow="sm"
            >
              <Card.Body>
                <VStack gap={4}>
                  <Text
                    fontSize="lg"
                    color={ongoingWorkout ? tertiaryTextFg : secondaryTextFg}
                  >
                    {ongoingWorkout
                      ? 'Tai aloita uusi treeni'
                      : 'Ei aktiivista treeniä'}
                  </Text>
                  <Text fontSize="sm" color={tertiaryTextFg}>
                    {!activeProgram
                      ? ongoingWorkout
                        ? 'Luo treeniohjelma Profiili-välilehdessä tai aloita tyhjä treeni'
                        : 'Luo ensin treeniohjelma Profiili-välilehdessä tai aloita tyhjä treeni'
                      : ongoingWorkout
                        ? 'Aloita uusi treeni (hylkää keskeneräinen)'
                        : 'Aloita uusi treeni napsauttamalla alla olevaa nappia'}
                  </Text>
                  <Button
                    colorPalette={ongoingWorkout ? 'gray' : 'blue'}
                    size="lg"
                    onClick={startWorkout}
                  >
                    <Play size={20} />
                    Aloita treeni
                  </Button>
                  {ongoingWorkout && (
                    <Text fontSize="xs" color={ongoingSubFg} textAlign="center">
                      ⚠️ Hylkää keskeneräinen treeni aloittaaksesi uuden
                    </Text>
                  )}
                </VStack>
              </Card.Body>
            </Card.Root>
          )}
        </VStack>
      </Container>
    );
  }

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      {/* Floating workout timers */}
      <HStack
        position="fixed"
        top={{ base: 4, md: 6 }}
        right={{ base: 4, md: 6 }}
        zIndex={1000}
        gap={2}
        align="center"
      >
        {/* Rest timer */}
        {isResting && (
          <HStack
            bg="orange.500"
            color="white"
            px={3}
            py={2}
            borderRadius="full"
            boxShadow="lg"
            fontFamily="mono"
            fontSize={{ base: 'md', md: 'lg' }}
            fontWeight="bold"
            gap={2}
            align="center"
          >
            <Text lineHeight={1}>💤 {formatTime(restTimer)}</Text>
            <IconButton
              aria-label="Stop rest timer"
              onClick={() => setIsResting(false)}
              size="xs"
              variant="ghost"
              color="white"
              _hover={{ bg: 'orange.600' }}
              borderRadius="full"
              minW="auto"
              h="1.5rem"
              p={1}
            >
              <X size={14} />
            </IconButton>
          </HStack>
        )}

        {/* Workout duration timer */}
        <Box
          bg="blue.600"
          color="white"
          px={4}
          py={2}
          borderRadius="full"
          boxShadow="lg"
          fontFamily="mono"
          fontSize={{ base: 'md', md: 'lg' }}
          fontWeight="bold"
          display="flex"
          alignItems="center"
          lineHeight={1}
        >
          ⏱️ {formatWorkoutDuration(workoutElapsedTime)}
        </Box>
      </HStack>

      <VStack gap={{ base: 8, md: 10 }} align="stretch">
        <VStack
          gap={{ base: 5, md: 6 }}
          align="stretch"
          pt={{ base: 1, md: 0 }}
        >
          <PageHeading icon={Dumbbell}>Aktiivinen treeni</PageHeading>
          <HStack
            gap={4}
            justify={{ base: 'center', md: 'flex-end' }}
            wrap={{ base: 'wrap', md: 'nowrap' }}
          >
            <Button
              onClick={onOpen}
              size={{ base: 'md', md: 'sm' }}
              variant="outline"
              flex={{ base: '1', md: '0' }}
              minW={{ base: 'auto', md: 'auto' }}
              rounded="lg"
            >
              <Plus size={16} />
              Lisää liike
            </Button>
            <Button
              variant="outline"
              colorPalette="red"
              onClick={finishWorkout}
              size={{ base: 'md', md: 'sm' }}
              flex={{ base: '1', md: '0' }}
              minW={{ base: 'auto', md: 'auto' }}
              rounded="lg"
            >
              Lopeta treeni
            </Button>
          </HStack>
        </VStack>

        {/* Exercises */}
        {currentWorkout.exercises.map((workoutExercise, exerciseIndex) => {
          const isCompleted = areAllSetsCompleted(workoutExercise);
          const isCollapsed = collapsedExercises.has(
            workoutExercise.exerciseId
          );
          const completedSetsCount = workoutExercise.sets.filter(
            set => set.completed
          ).length;
          const totalSetsCount = workoutExercise.sets.length;

          return (
            <Card.Root
              key={workoutExercise.exerciseId}
              bg={panelBg}
              borderWidth="1px"
              borderColor={homeBorder}
              rounded="xl"
              boxShadow="sm"
            >
              <Card.Header pb={isCollapsed ? 4 : undefined}>
                <VStack gap={3} align="stretch">
                  <HStack justify="space-between" align="start">
                    <VStack align="start" gap={2} flex="1">
                      <HStack align="center" gap={2} flexWrap="wrap">
                        <Heading size="md">
                          {workoutExercise.exercise.name}
                        </Heading>
                        {isCompleted && (
                          <Badge
                            colorPalette="green"
                            display="flex"
                            alignItems="center"
                            gap={1}
                          >
                            <Check size={12} />
                            Valmis
                          </Badge>
                        )}
                      </HStack>
                      {!isCollapsed && (
                        <>
                          <Text fontSize="sm" color={tertiaryTextFg} w="full">
                            Tavoitepaino: {workoutExercise.targetWeight} kg
                          </Text>
                          <HStack gap={2} wrap="wrap" align="center">
                            {workoutExercise.exercise.muscle_groups.map(
                              muscle => (
                                <Badge
                                  key={muscle}
                                  colorPalette="blue"
                                  size="sm"
                                >
                                  {translateMuscleGroup(muscle)}
                                </Badge>
                              )
                            )}
                            <Badge colorPalette="gray" size="sm">
                              {completedSetsCount}/{totalSetsCount} sarjaa
                            </Badge>
                          </HStack>
                        </>
                      )}
                    </VStack>
                    <HStack gap={1} flexShrink={0}>
                      <IconButton
                        aria-label={
                          isCollapsed ? 'Laajenna liike' : 'Pienennä liike'
                        }
                        size="sm"
                        variant="ghost"
                        colorPalette={isCompleted ? 'green' : 'gray'}
                        onClick={() =>
                          toggleExerciseCollapse(workoutExercise.exerciseId)
                        }
                        title={
                          isCollapsed ? 'Laajenna liike' : 'Pienennä liike'
                        }
                      >
                        {isCollapsed ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronUp size={16} />
                        )}
                      </IconButton>
                      <IconButton
                        aria-label="Korvaa liike"
                        size="sm"
                        variant="ghost"
                        colorPalette="orange"
                        onClick={() =>
                          openReplaceExerciseDialogRoot(exerciseIndex)
                        }
                        title="Korvaa liike toisella"
                      >
                        <RefreshCw size={16} />
                      </IconButton>
                      <IconButton
                        aria-label="Katso ohjevideo"
                        size="sm"
                        variant="ghost"
                        colorPalette="blue"
                        onClick={() =>
                          showExerciseVideo(workoutExercise.exercise)
                        }
                      >
                        <Video size={16} />
                      </IconButton>
                    </HStack>
                  </HStack>
                </VStack>
              </Card.Header>
              {!isCollapsed && (
                <Card.Body p={{ base: 3, md: 2 }}>
                  <VStack gap={{ base: 2, md: 2 }}>
                    {workoutExercise.sets.map((set, setIndex) => (
                      <motion.div
                        key={`${set.id}-${set.completed}`}
                        initial={{ opacity: 0.92, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        style={{ width: '100%' }}
                      >
                        <Card.Root
                          variant="outline"
                          w="full"
                          rounded="lg"
                          borderColor={homeBorder}
                          boxShadow="xs"
                        >
                          <Card.Body
                            py={set.completed ? 1.5 : 2.5}
                            px={{ base: 2.5, md: 3 }}
                          >
                            {set.completed ? (
                              // Compact view for completed sets
                              <HStack
                                justify="space-between"
                                align="center"
                                w="full"
                              >
                                <HStack gap={3} align="center">
                                  <Badge
                                    colorPalette="green"
                                    display="flex"
                                    alignItems="center"
                                    gap={1}
                                    size="sm"
                                  >
                                    <Check size={10} />
                                    Sarja {setIndex + 1}
                                  </Badge>
                                  <Text
                                    fontSize="sm"
                                    fontWeight="medium"
                                    color={setMetaFg}
                                  >
                                    {set.reps} × {set.weight}kg
                                  </Text>
                                </HStack>
                                <Button
                                  size="xs"
                                  colorPalette="orange"
                                  variant="ghost"
                                  onClick={() =>
                                    uncompleteSet(exerciseIndex, setIndex)
                                  }
                                  title="Peru merkintä"
                                >
                                  <X size={12} />
                                </Button>
                              </HStack>
                            ) : (
                              <Flex
                                align={{ base: 'stretch', sm: 'center' }}
                                direction={{ base: 'column', sm: 'row' }}
                                gap={2}
                                w="full"
                              >
                                <HStack
                                  gap={3}
                                  align="center"
                                  flex="1"
                                  minW={0}
                                  flexWrap="wrap"
                                >
                                  <Text
                                    fontWeight="semibold"
                                    fontSize="sm"
                                    whiteSpace="nowrap"
                                  >
                                    Sarja {setIndex + 1}
                                  </Text>
                                  {isSetInEditMode(exerciseIndex, setIndex) ? (
                                    <HStack gap={2} flex="1" minW={0}>
                                      <NumberInputRoot
                                        size="sm"
                                        value={set.reps?.toString() || ''}
                                        onValueChange={({ value }) => {
                                          if (value.trim() === '') return;
                                          const n = parseInt(value, 10);
                                          if (Number.isNaN(n)) return;
                                          void updateSet(
                                            exerciseIndex,
                                            setIndex,
                                            {
                                              reps: n,
                                            }
                                          );
                                        }}
                                        min={1}
                                        max={50}
                                        clampValueOnBlur={false}
                                        disabled={false}
                                        flex="1"
                                        minW="4.5rem"
                                      >
                                        <NumberInputField
                                          textAlign="center"
                                          aria-label="Toistot"
                                        />
                                      </NumberInputRoot>
                                      <NumberInputRoot
                                        size="sm"
                                        value={
                                          weightDraftBySet[
                                            getSetEditKey(
                                              exerciseIndex,
                                              setIndex
                                            )
                                          ] ?? String(set.weight ?? 0)
                                        }
                                        onValueChange={({ value }) => {
                                          const key = getSetEditKey(
                                            exerciseIndex,
                                            setIndex
                                          );
                                          setWeightDraftBySet(prev => ({
                                            ...prev,
                                            [key]: value,
                                          }));
                                          if (value.trim() === '') return;
                                          const n = parseFloat(value);
                                          if (Number.isNaN(n)) return;
                                          void updateSet(
                                            exerciseIndex,
                                            setIndex,
                                            {
                                              weight: n,
                                            }
                                          );
                                        }}
                                        min={0}
                                        max={500}
                                        step={0.5}
                                        clampValueOnBlur={false}
                                        disabled={false}
                                        flex="1"
                                        minW="4.5rem"
                                      >
                                        <NumberInputField
                                          textAlign="center"
                                          aria-label="Paino kiloina"
                                        />
                                      </NumberInputRoot>
                                    </HStack>
                                  ) : (
                                    <HStack
                                      gap={4}
                                      align="baseline"
                                      flexWrap="wrap"
                                    >
                                      <HStack gap={1} align="baseline">
                                        <Text
                                          fontSize="xs"
                                          color={secondaryTextFg}
                                        >
                                          Toistot
                                        </Text>
                                        <Text
                                          fontSize="md"
                                          fontWeight="semibold"
                                        >
                                          {set.reps || 0}
                                        </Text>
                                      </HStack>
                                      <HStack gap={1} align="baseline">
                                        <Text
                                          fontSize="xs"
                                          color={secondaryTextFg}
                                        >
                                          Paino
                                        </Text>
                                        <Text
                                          fontSize="md"
                                          fontWeight="semibold"
                                        >
                                          {set.weight || 0} kg
                                        </Text>
                                      </HStack>
                                    </HStack>
                                  )}
                                </HStack>
                                <HStack
                                  gap={1.5}
                                  w={{ base: 'full', sm: 'auto' }}
                                  flexShrink={0}
                                  align="center"
                                  justify={{ base: 'stretch', sm: 'flex-end' }}
                                >
                                  <IconButton
                                    size="sm"
                                    variant={
                                      isSetInEditMode(exerciseIndex, setIndex)
                                        ? 'solid'
                                        : 'outline'
                                    }
                                    colorPalette="blue"
                                    onClick={() =>
                                      toggleSetEditMode(exerciseIndex, setIndex)
                                    }
                                    aria-label="Muokkaa sarjaa"
                                  >
                                    <Edit size={14} />
                                  </IconButton>
                                  <Button
                                    size="sm"
                                    colorPalette="green"
                                    onClick={() =>
                                      completeSet(exerciseIndex, setIndex)
                                    }
                                    flex={{ base: 1 }}
                                    minW={0}
                                    rounded="md"
                                    title="Merkitse valmiiksi"
                                  >
                                    <Check size={14} />
                                    Valmis
                                  </Button>
                                </HStack>
                              </Flex>
                            )}
                          </Card.Body>
                        </Card.Root>
                      </motion.div>
                    ))}
                  </VStack>
                </Card.Body>
              )}
            </Card.Root>
          );
        })}

        {currentWorkout.exercises.length === 0 && (
          <Card.Root
            textAlign="center"
            p={8}
            bg={panelBg}
            borderWidth="1px"
            borderColor={homeBorder}
            rounded="xl"
            boxShadow="sm"
          >
            <Card.Body>
              <VStack gap={4}>
                <Text fontSize="lg" color={secondaryTextFg}>
                  Ei liikkeitä valittu
                </Text>
                <Text fontSize="sm" color={tertiaryTextFg}>
                  Lisää liikkeitä aloittaaksesi treenin
                </Text>
                <Button onClick={onOpen} colorPalette="blue">
                  <Plus size={16} />
                  Lisää liike
                </Button>
              </VStack>
            </Card.Body>
          </Card.Root>
        )}
      </VStack>

      {/* Exercise Selection DialogRoot */}
      <DialogRoot
        open={isOpen}
        onOpenChange={({ open }) => !open && onClose()}
        size="xl"
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Valitse liikkeet</DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody>
            <VStack gap={4} align="stretch">
              <Text fontSize="sm" color={secondaryTextFg}>
                Valitse liikkeet, jotka haluat lisätä treeniin:
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                {DEFAULT_EXERCISES.map(exercise => (
                  <Card.Root
                    key={exercise.id}
                    variant="outline"
                    cursor="pointer"
                    onClick={() => {
                      setSelectedExercises(prev =>
                        prev.some(e => e.id === exercise.id)
                          ? prev.filter(e => e.id !== exercise.id)
                          : [...prev, exercise]
                      );
                    }}
                    bg={
                      selectedExercises.some(e => e.id === exercise.id)
                        ? 'blue.50'
                        : 'white'
                    }
                    borderColor={
                      selectedExercises.some(e => e.id === exercise.id)
                        ? 'blue.200'
                        : 'gray.200'
                    }
                  >
                    <Card.Body py={3}>
                      <HStack justify="space-between">
                        <VStack align="start" gap={1}>
                          <Text fontWeight="semibold" fontSize="sm">
                            {exercise.name}
                          </Text>
                          <HStack gap={1}>
                            {exercise.muscle_groups.slice(0, 2).map(muscle => (
                              <Badge key={muscle} size="sm" colorPalette="gray">
                                {translateMuscleGroup(muscle)}
                              </Badge>
                            ))}
                          </HStack>
                        </VStack>
                        <Checkbox
                          checked={selectedExercises.some(
                            e => e.id === exercise.id
                          )}
                          colorPalette="blue"
                        />
                      </HStack>
                    </Card.Body>
                  </Card.Root>
                ))}
              </SimpleGrid>
            </VStack>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Peruuta
            </Button>
            <Button
              colorPalette="blue"
              onClick={addExercisesToWorkout}
              disabled={selectedExercises.length === 0}
            >
              Lisää {selectedExercises.length} liikettä
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      {/* Exercise Video DialogRoot */}
      <DialogRoot
        open={isVideoOpen}
        onOpenChange={({ open }) => !open && onVideoClose()}
        size="xl"
      >
        <DialogContent
          mx={{ base: 4, md: 'auto' }}
          my={{ base: 4, md: 'auto' }}
          marginTop={{ base: 4, md: 'auto' }}
          maxH={{ base: 'calc(100vh - 2rem)', md: 'auto' }}
          position={{ base: 'absolute', md: 'relative' }}
          top={{ base: 0, md: 'auto' }}
        >
          <DialogHeader>{selectedExerciseForVideo?.name}</DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <VStack gap={4} align="stretch">
              <ExerciseVideoEmbed
                videoUrl={selectedExerciseForVideo?.videoUrl}
                title={selectedExerciseForVideo?.name ?? ''}
              />

              {/* Exercise Details */}
              {selectedExerciseForVideo && (
                <VStack gap={3} align="stretch">
                  <Box>
                    <Text fontWeight="semibold" mb={2}>
                      Lihasryhmät:
                    </Text>
                    <HStack wrap="wrap" gap={2}>
                      {selectedExerciseForVideo.muscle_groups.map(muscle => (
                        <Badge
                          key={muscle}
                          colorPalette="blue"
                          variant="subtle"
                        >
                          {translateMuscleGroup(muscle)}
                        </Badge>
                      ))}
                    </HStack>
                  </Box>

                  {selectedExerciseForVideo.equipment && (
                    <Box>
                      <Text fontWeight="semibold" mb={2}>
                        Välineet:
                      </Text>
                      <Badge colorPalette="green" variant="subtle">
                        {selectedExerciseForVideo.equipment}
                      </Badge>
                    </Box>
                  )}

                  {selectedExerciseForVideo.instructions && (
                    <Box>
                      <Text fontWeight="semibold" mb={2}>
                        Ohjeet:
                      </Text>
                      <Text color={emphasisTextFg}>
                        {selectedExerciseForVideo.instructions}
                      </Text>
                    </Box>
                  )}

                  {selectedExerciseForVideo.equipment !== 'kehonpaino' &&
                    selectedExerciseForVideo.equipment !== 'ei välineitä' && (
                      <Box>
                        <Text fontWeight="semibold" mb={2}>
                          Painohistoria:
                        </Text>
                        {exerciseVideoStats ? (
                          <VStack gap={2} align="stretch">
                            <HStack gap={4}>
                              <Text fontSize="sm" color={secondaryTextFg}>
                                Viimeisin paino: {exerciseVideoStats.lastWeight}{' '}
                                kg
                              </Text>
                              <Text fontSize="sm" color={secondaryTextFg}>
                                Enimmäispaino: {exerciseVideoStats.maxWeight} kg
                              </Text>
                            </HStack>
                            {exerciseVideoProgress.length > 0 && (
                              <Box>
                                <Text
                                  fontSize="xs"
                                  color={tertiaryTextFg}
                                  mb={1}
                                >
                                  Viimeisimmät treenit:
                                </Text>
                                <VStack gap={1} align="stretch">
                                  {exerciseVideoProgress.map((p, i) => (
                                    <HStack
                                      key={i}
                                      justify="space-between"
                                      fontSize="sm"
                                    >
                                      <Text>
                                        {p.date?.toDate?.()
                                          ? new Date(
                                              p.date.toDate()
                                            ).toLocaleDateString('fi-FI')
                                          : '-'}
                                      </Text>
                                      <Text fontWeight="medium">
                                        {p.maxWeight} kg
                                      </Text>
                                    </HStack>
                                  ))}
                                </VStack>
                              </Box>
                            )}
                          </VStack>
                        ) : (
                          <Text fontSize="sm" color={tertiaryTextFg}>
                            Ei painohistoriaa
                          </Text>
                        )}
                      </Box>
                    )}
                </VStack>
              )}
            </VStack>
          </DialogBody>
          <DialogFooter>
            <Button onClick={handleVideoDialogRootClose}>Sulje</Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      {/* Continue Ongoing Workout DialogRoot */}
      <DialogRoot
        open={isContinueOpen}
        onOpenChange={({ open }) => !open && onContinueClose()}
      >
        <DialogContent>
          <DialogHeader>Keskeneräinen treeni löytyi</DialogHeader>
          <DialogBody>
            {ongoingWorkout && (
              <VStack gap={4} align="stretch">
                <Text>
                  Sinulla on keskeneräinen treeni{' '}
                  {new Date(ongoingWorkout.date.toDate()).toLocaleDateString(
                    'fi-FI'
                  )}{' '}
                  alkaen.
                </Text>

                {ongoingWorkout.exercises.length > 0 && (
                  <Box>
                    <Text fontWeight="semibold" mb={2}>
                      Liikkeet:
                    </Text>
                    <VStack gap={1} align="stretch">
                      {ongoingWorkout.exercises
                        .slice(0, 3)
                        .map(workoutExercise => (
                          <Text
                            key={workoutExercise.exerciseId}
                            fontSize="sm"
                            color={secondaryTextFg}
                          >
                            • {workoutExercise.exercise.name}
                          </Text>
                        ))}
                      {ongoingWorkout.exercises.length > 3 && (
                        <Text fontSize="sm" color={tertiaryTextFg}>
                          ...ja {ongoingWorkout.exercises.length - 3} muuta
                          liikettä
                        </Text>
                      )}
                    </VStack>
                  </Box>
                )}

                <Text fontSize="sm" color={secondaryTextFg}>
                  Haluatko jatkaa treenin keskeytyneestä kohdasta vai aloittaa
                  uuden treinin?
                </Text>
              </VStack>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" mr={3} onClick={discardOngoingWorkout}>
              Hylkää ja aloita uusi
            </Button>
            <Button colorPalette="blue" onClick={continueOngoingWorkout}>
              Jatka treeniä
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      {/* Exercise Replacement DialogRoot */}
      <DialogRoot
        open={replaceExerciseDialogRoot.isOpen}
        onOpenChange={({ open }) => !open && closeReplaceExerciseDialogRoot()}
        size="xl"
      >
        <DialogContent>
          <DialogHeader>
            Korvaa liike: {replaceExerciseDialogRoot.exercise.name}
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <VStack gap={4} align="stretch">
              {/* Mode: Choice - Ask user how they want to select replacement */}
              {replaceExerciseDialogRoot.mode === 'choice' && (
                <VStack gap={4} align="stretch">
                  <Text
                    fontSize="sm"
                    color={secondaryTextFg}
                    textAlign="center"
                  >
                    Miten haluat valita korvaavan liikkeen?
                  </Text>

                  <VStack gap={3} align="stretch">
                    <Card.Root
                      variant="outline"
                      cursor="pointer"
                      onClick={fetchAISuggestions}
                      _hover={{ borderColor: 'purple.300', bg: 'purple.50' }}
                    >
                      <Card.Body py={4}>
                        <HStack gap={3}>
                          <Box
                            bg="purple.100"
                            p={3}
                            borderRadius="lg"
                            color={accentPurpleSoftFg}
                          >
                            <Sparkles size={24} />
                          </Box>
                          <VStack gap={1} align="start" flex="1">
                            <Text
                              fontWeight="semibold"
                              color={accentPurpleHeadingFg}
                            >
                              🤖 Käytä tekoälyä
                            </Text>
                            <Text fontSize="sm" color={secondaryTextFg}>
                              AI ehdottaa sopivia vaihtoehtoja lihasryhmien ja
                              välineiden perusteella
                            </Text>
                          </VStack>
                        </HStack>
                      </Card.Body>
                    </Card.Root>

                    <Card.Root
                      variant="outline"
                      cursor="pointer"
                      onClick={openManualSelection}
                      _hover={{ borderColor: 'blue.300', bg: 'blue.50' }}
                    >
                      <Card.Body py={4}>
                        <HStack gap={3}>
                          <Box
                            bg="blue.100"
                            p={3}
                            borderRadius="lg"
                            color={accentBlueSoftFg}
                          >
                            <List size={24} />
                          </Box>
                          <VStack gap={1} align="start" flex="1">
                            <Text
                              fontWeight="semibold"
                              color={weekSummaryTitleFg}
                            >
                              📋 Valitse itse
                            </Text>
                            <Text fontSize="sm" color={secondaryTextFg}>
                              Selaa kaikkia liikkeitä ja valitse haluamasi
                            </Text>
                          </VStack>
                        </HStack>
                      </Card.Body>
                    </Card.Root>
                  </VStack>
                </VStack>
              )}

              {/* Mode: Manual - Show all exercises with search */}
              {replaceExerciseDialogRoot.mode === 'manual' &&
                !replaceExerciseDialogRoot.showReplaceOptions && (
                  <VStack gap={4} align="stretch">
                    {/* Search bar */}
                    <Box position="relative">
                      <HStack
                        bg="gray.50"
                        borderRadius="lg"
                        px={3}
                        py={2}
                        border="1px solid"
                        borderColor="gray.200"
                      >
                        <Search size={18} color="gray" />
                        <input
                          type="text"
                          placeholder="Hae liikettä..."
                          value={replaceExerciseDialogRoot.searchTerm}
                          onChange={e =>
                            setReplaceExerciseDialogRoot(prev => ({
                              ...prev,
                              searchTerm: e.target.value,
                            }))
                          }
                          style={{
                            flex: 1,
                            background: 'transparent',
                            border: 'none',
                            outline: 'none',
                            fontSize: '14px',
                          }}
                        />
                        {replaceExerciseDialogRoot.searchTerm && (
                          <IconButton
                            aria-label="Tyhjennä haku"
                            size="xs"
                            variant="ghost"
                            onClick={() =>
                              setReplaceExerciseDialogRoot(prev => ({
                                ...prev,
                                searchTerm: '',
                              }))
                            }
                          >
                            <X size={14} />
                          </IconButton>
                        )}
                      </HStack>
                    </Box>

                    {/* Exercise list */}
                    <Box maxH="400px" overflowY="auto" pr={2}>
                      <VStack gap={2} align="stretch">
                        {DEFAULT_EXERCISES.filter(exercise => {
                          // Don't show the current exercise being replaced
                          if (
                            exercise.id ===
                            replaceExerciseDialogRoot.exercise.id
                          )
                            return false;

                          // Filter by search term
                          const searchLower =
                            replaceExerciseDialogRoot.searchTerm.toLowerCase();
                          if (!searchLower) return true;

                          return (
                            exercise.name.toLowerCase().includes(searchLower) ||
                            exercise.muscle_groups.some(m =>
                              translateMuscleGroup(m)
                                .toLowerCase()
                                .includes(searchLower)
                            ) ||
                            (exercise.equipment
                              ?.toLowerCase()
                              .includes(searchLower) ??
                              false)
                          );
                        })
                          .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
                          .map(exercise => (
                            <Card.Root
                              key={exercise.id}
                              variant="outline"
                              cursor="pointer"
                              onClick={() => selectManualExercise(exercise)}
                              _hover={{
                                borderColor: 'blue.300',
                                bg: 'blue.50',
                              }}
                            >
                              <Card.Body py={2} px={3}>
                                <HStack justify="space-between" align="center">
                                  <VStack align="start" gap={0.5} flex="1">
                                    <Text fontWeight="medium" fontSize="sm">
                                      {exercise.name}
                                    </Text>
                                    <HStack gap={1} wrap="wrap">
                                      {exercise.muscle_groups
                                        .slice(0, 2)
                                        .map(muscle => (
                                          <Badge
                                            key={muscle}
                                            size="sm"
                                            colorPalette="blue"
                                            variant="subtle"
                                          >
                                            {translateMuscleGroup(muscle)}
                                          </Badge>
                                        ))}
                                      {exercise.equipment && (
                                        <Badge
                                          size="sm"
                                          colorPalette="gray"
                                          variant="subtle"
                                        >
                                          {exercise.equipment}
                                        </Badge>
                                      )}
                                    </HStack>
                                  </VStack>
                                </HStack>
                              </Card.Body>
                            </Card.Root>
                          ))}
                      </VStack>
                    </Box>
                  </VStack>
                )}

              {/* Mode: AI - Loading or showing suggestions */}
              {replaceExerciseDialogRoot.mode === 'ai' &&
                !replaceExerciseDialogRoot.showReplaceOptions && (
                  <>
                    {replaceExerciseDialogRoot.loading ? (
                      <VStack gap={4} py={8}>
                        <ProgressCircleRoot value={null} color="blue.400" />
                        <Text textAlign="center" color={secondaryTextFg}>
                          AI etsii sopivia vaihtoehtoja...
                        </Text>
                      </VStack>
                    ) : replaceExerciseDialogRoot.suggestions.length > 0 ? (
                      <>
                        <Text fontSize="sm" color={secondaryTextFg}>
                          AI suosittelee näitä liikkeitä korvaamaan{' '}
                          <Text as="span" fontWeight="semibold">
                            {replaceExerciseDialogRoot.exercise.name}
                          </Text>
                          :
                        </Text>
                        <VStack gap={3} align="stretch">
                          {replaceExerciseDialogRoot.suggestions.map(
                            (suggestion: any, index: number) => {
                              const exercise = DEFAULT_EXERCISES.find(
                                ex => ex.id === suggestion.exerciseId
                              );
                              if (!exercise) return null;

                              return (
                                <Card.Root
                                  key={suggestion.exerciseId}
                                  variant="outline"
                                  cursor="pointer"
                                  onClick={() =>
                                    handleExerciseSelection(suggestion)
                                  }
                                  _hover={{
                                    borderColor: 'blue.300',
                                    bg: 'blue.50',
                                  }}
                                >
                                  <Card.Body py={3}>
                                    <VStack gap={2} align="stretch">
                                      <HStack
                                        justify="space-between"
                                        align="start"
                                      >
                                        <VStack align="start" gap={1} flex="1">
                                          <Text
                                            fontWeight="semibold"
                                            fontSize="md"
                                          >
                                            {suggestion.name}
                                          </Text>
                                          <HStack gap={2} wrap="wrap">
                                            {exercise.muscle_groups.map(
                                              (muscle: string) => (
                                                <Badge
                                                  key={muscle}
                                                  size="sm"
                                                  colorPalette="blue"
                                                >
                                                  {translateMuscleGroup(muscle)}
                                                </Badge>
                                              )
                                            )}
                                          </HStack>
                                          {exercise.equipment && (
                                            <Text
                                              fontSize="xs"
                                              color={tertiaryTextFg}
                                            >
                                              Välineet: {exercise.equipment}
                                            </Text>
                                          )}
                                        </VStack>
                                        <VStack
                                          gap={1}
                                          align="end"
                                          flexShrink={0}
                                        >
                                          <Badge
                                            colorPalette={
                                              suggestion.similarity >= 80
                                                ? 'green'
                                                : suggestion.similarity >= 60
                                                  ? 'orange'
                                                  : 'gray'
                                            }
                                            size="sm"
                                          >
                                            {suggestion.similarity}%
                                            samankaltainen
                                          </Badge>
                                          <Badge
                                            colorPalette="purple"
                                            size="sm"
                                            variant="outline"
                                          >
                                            #{index + 1} suositus
                                          </Badge>
                                        </VStack>
                                      </HStack>
                                      <Text
                                        fontSize="sm"
                                        color={emphasisTextFg}
                                      >
                                        {suggestion.reason}
                                      </Text>
                                    </VStack>
                                  </Card.Body>
                                </Card.Root>
                              );
                            }
                          )}
                        </VStack>
                      </>
                    ) : (
                      <VStack gap={4} py={8}>
                        <Text textAlign="center" color={secondaryTextFg}>
                          Ei löytynyt sopivia vaihtoehtoja tälle liikkeelle.
                        </Text>
                        <Button
                          variant="outline"
                          colorPalette="blue"
                          onClick={openManualSelection}
                        >
                          <List size={16} />
                          Valitse manuaalisesti
                        </Button>
                      </VStack>
                    )}
                  </>
                )}

              {/* Show replacement options (after selecting an exercise) */}
              {replaceExerciseDialogRoot.showReplaceOptions &&
                replaceExerciseDialogRoot.selectedSuggestion && (
                  <VStack gap={6} align="stretch">
                    <VStack gap={3} align="stretch">
                      <Text fontSize="md" fontWeight="semibold">
                        Valittu liike:{' '}
                        {replaceExerciseDialogRoot.selectedSuggestion.name}
                      </Text>
                      {replaceExerciseDialogRoot.selectedSuggestion.reason !==
                        'Manuaalisesti valittu' && (
                        <Text fontSize="sm" color={secondaryTextFg}>
                          {replaceExerciseDialogRoot.selectedSuggestion.reason}
                        </Text>
                      )}
                    </VStack>

                    <Separator />

                    <VStack gap={4} align="stretch">
                      <Text fontSize="md" fontWeight="semibold">
                        Miten haluat korvata liikkeen?
                      </Text>

                      <VStack gap={3} align="stretch">
                        <Card.Root
                          variant="outline"
                          cursor="pointer"
                          onClick={() => replaceExercise(false)}
                          _hover={{ borderColor: 'blue.300', bg: 'blue.50' }}
                        >
                          <Card.Body py={4}>
                            <VStack gap={2} align="start">
                              <Text
                                fontWeight="semibold"
                                color={accentBlueSoftFg}
                              >
                                🔄 Korvaa vain tässä treenissä
                              </Text>
                              <Text fontSize="sm" color={secondaryTextFg}>
                                Liike korvataan vain tälle treenikerralle.
                                Treeniohjelma pysyy ennallaan.
                              </Text>
                            </VStack>
                          </Card.Body>
                        </Card.Root>

                        {activeProgram && (
                          <Card.Root
                            variant="outline"
                            cursor="pointer"
                            onClick={() => replaceExercise(true)}
                            _hover={{
                              borderColor: 'orange.300',
                              bg: 'orange.50',
                            }}
                          >
                            <Card.Body py={4}>
                              <VStack gap={2} align="start">
                                <Text
                                  fontWeight="semibold"
                                  color={ongoingSubFg}
                                >
                                  💾 Korvaa myös ohjelmassa
                                </Text>
                                <Text fontSize="sm" color={secondaryTextFg}>
                                  Liike korvataan tässä treenissä JA päivitetään
                                  pysyvästi ohjelmaan &quot;{activeProgram.name}
                                  &quot;.
                                </Text>
                              </VStack>
                            </Card.Body>
                          </Card.Root>
                        )}
                      </VStack>
                    </VStack>
                  </VStack>
                )}
            </VStack>
          </DialogBody>
          <DialogFooter>
            {replaceExerciseDialogRoot.showReplaceOptions ? (
              <HStack gap={3} w="full" justify="flex-end">
                <Button
                  variant="outline"
                  colorPalette="gray"
                  onClick={goBackToSuggestions}
                >
                  Takaisin
                </Button>
                <Button
                  variant="outline"
                  colorPalette="red"
                  onClick={closeReplaceExerciseDialogRoot}
                >
                  Peruuta
                </Button>
              </HStack>
            ) : replaceExerciseDialogRoot.mode !== 'choice' ? (
              <HStack gap={3} w="full" justify="flex-end">
                <Button
                  variant="outline"
                  colorPalette="gray"
                  onClick={goBackToChoice}
                >
                  Takaisin
                </Button>
                <Button
                  variant="outline"
                  colorPalette="red"
                  onClick={closeReplaceExerciseDialogRoot}
                >
                  Peruuta
                </Button>
              </HStack>
            ) : (
              <Button
                variant="outline"
                colorPalette="red"
                onClick={closeReplaceExerciseDialogRoot}
              >
                Peruuta
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      {/* Workout Complete Prompt DialogRoot */}
      <DialogRoot
        open={isFinishPromptOpen}
        onOpenChange={({ open }) => !open && onFinishPromptClose()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>🎉 Treeni valmis!</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <VStack gap={4} align="stretch">
              <Text fontSize="lg" textAlign="center">
                Olet suorittanut kaikki liikkeet!
              </Text>
              <Text color={secondaryTextFg} textAlign="center">
                Haluatko lopettaa treenin?
              </Text>
            </VStack>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" mr={3} onClick={onFinishPromptClose}>
              Jatka vielä
            </Button>
            <Button
              colorPalette="green"
              onClick={() => {
                onFinishPromptClose();
                finishWorkout();
              }}
            >
              <Check size={16} />
              Lopeta treeni
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Container>
  );
}
