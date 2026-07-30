'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  useReducer,
} from 'react';
import { useDisclosure, useBreakpointValue } from '@chakra-ui/react';
import { useAuth } from '@/context/AuthContext';
import { getUserWorkoutsByDateRange, deleteWorkout } from '@/lib/firestore';
import { Workout } from '@/types';
import { Timestamp } from 'firebase/firestore';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
} from 'date-fns';
import { useMotionSafeTransition, motionTransition } from '@/lib/motion';
import { useColorModeValue } from '@/components/ui/color-mode';
import { notificationService } from '@/lib/notificationService';
import { toaster } from '@/components/ui/toaster-store';

export type ViewMode = 'month' | 'week' | 'year';

interface CalendarState {
  localDate: Date;
  currentYear: number;
  viewMode: ViewMode;
}

type CalendarAction =
  | { type: 'SET_VIEW_MODE'; viewMode: ViewMode }
  | { type: 'NAVIGATE'; direction: 'prev' | 'next' }
  | { type: 'SELECT_MONTH'; month: number };

function deriveCurrentDate(state: CalendarState): Date {
  const d = new Date(state.localDate);
  d.setFullYear(state.currentYear);
  return d;
}

function calendarReducer(
  state: CalendarState,
  action: CalendarAction
): CalendarState {
  switch (action.type) {
    case 'SET_VIEW_MODE':
      return { ...state, viewMode: action.viewMode };
    case 'NAVIGATE': {
      if (state.viewMode === 'year') {
        const newYear =
          action.direction === 'next'
            ? state.currentYear + 1
            : state.currentYear - 1;
        return { ...state, currentYear: newYear };
      }
      const currentDate = deriveCurrentDate(state);
      const newDate =
        state.viewMode === 'month'
          ? action.direction === 'next'
            ? addMonths(currentDate, 1)
            : subMonths(currentDate, 1)
          : action.direction === 'next'
            ? addWeeks(currentDate, 1)
            : subWeeks(currentDate, 1);
      return {
        ...state,
        localDate: newDate,
        currentYear: newDate.getFullYear(),
      };
    }
    case 'SELECT_MONTH': {
      const newDate = new Date(state.currentYear, action.month, 1);
      return { ...state, localDate: newDate, viewMode: 'month' };
    }
  }
}

interface SelectionState {
  selectedDate: Date | null;
  selectedWorkouts: Workout[];
  workoutToDelete: Workout | null;
}

type SelectionAction =
  | { type: 'OPEN_DAY'; date: Date; workouts: Workout[] }
  | { type: 'SET_WORKOUT_TO_DELETE'; workout: Workout }
  | { type: 'CLEAR_WORKOUT_TO_DELETE' }
  | { type: 'REMOVE_WORKOUT'; id: string }
  | { type: 'CLEAR' };

const initialSelectionState: SelectionState = {
  selectedDate: null,
  selectedWorkouts: [],
  workoutToDelete: null,
};

function selectionReducer(
  state: SelectionState,
  action: SelectionAction
): SelectionState {
  switch (action.type) {
    case 'OPEN_DAY':
      return {
        ...state,
        selectedDate: action.date,
        selectedWorkouts: action.workouts,
      };
    case 'SET_WORKOUT_TO_DELETE':
      return { ...state, workoutToDelete: action.workout };
    case 'CLEAR_WORKOUT_TO_DELETE':
      return { ...state, workoutToDelete: null };
    case 'REMOVE_WORKOUT':
      return {
        ...state,
        selectedWorkouts: state.selectedWorkouts.filter(
          w => w.id !== action.id
        ),
      };
    case 'CLEAR':
      return initialSelectionState;
  }
}

export interface WorkoutStats {
  count: number;
  exercises: number;
  avgDuration: number;
  completedSets: number;
}

function computeWorkoutStats(workouts: Workout[]): WorkoutStats {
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

export function useCalendarView() {
  const { user } = useAuth();
  const [calendar, dispatchCalendar] = useReducer(
    calendarReducer,
    undefined,
    () => {
      const now = new Date();
      return {
        localDate: now,
        currentYear: now.getFullYear(),
        viewMode: 'month' as ViewMode,
      };
    }
  );
  const { localDate, currentYear, viewMode } = calendar;
  const currentDate = useMemo(() => {
    const d = new Date(localDate);
    d.setFullYear(currentYear);
    return d;
  }, [localDate, currentYear]);

  const [selection, dispatchSelection] = useReducer(
    selectionReducer,
    initialSelectionState
  );
  const { selectedDate, selectedWorkouts, workoutToDelete } = selection;

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [todayInfo] = useState(() => {
    const now = new Date();
    return { month: now.getMonth(), year: now.getFullYear() };
  });
  const { open, onOpen, onClose } = useDisclosure();
  const {
    open: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const cardBg = useColorModeValue('bg.panel', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const mutedFg = useColorModeValue('gray.600', 'gray.300');
  const workoutAccentFg = useColorModeValue('green.600', 'green.400');
  const isMdUp = useBreakpointValue({ base: false, md: true });
  const gridTransition = useMotionSafeTransition(motionTransition.fast);
  const calendarGridKey =
    viewMode === 'year'
      ? `y-${currentYear}`
      : `${viewMode}-${format(currentDate, 'yyyy-MM')}`;

  const loadWorkouts = useCallback(async () => {
    if (!user?.email) return;

    let startDate: Date;
    let endDate: Date;

    if (viewMode === 'year') {
      startDate = new Date(currentYear, 0, 1);
      endDate = new Date(currentYear, 11, 31);
    } else if (viewMode === 'month') {
      startDate = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
      endDate = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    } else {
      startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
      endDate = endOfWeek(currentDate, { weekStartsOn: 1 });
    }

    try {
      const workoutData = await getUserWorkoutsByDateRange(
        user.email,
        Timestamp.fromDate(startDate),
        Timestamp.fromDate(endDate)
      );
      setWorkouts(workoutData);
    } catch (error) {
      console.error('Error loading workouts:', error);
    }
  }, [user, currentDate, viewMode, currentYear]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadWorkouts();
    }, 0);
    return () => clearTimeout(t);
  }, [loadWorkouts]);

  const days = useMemo(() => {
    if (viewMode === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    }
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: weekStart, end: weekEnd });
  }, [viewMode, currentDate]);

  const workoutsByDay = useMemo(() => {
    const map = new Map<string, Workout[]>();
    for (const workout of workouts) {
      const key = format(workout.date.toDate(), 'yyyy-MM-dd');
      const existing = map.get(key);
      if (existing) {
        existing.push(workout);
      } else {
        map.set(key, [workout]);
      }
    }
    return map;
  }, [workouts]);

  const workoutsByMonth = useMemo(() => {
    const byMonth: Workout[][] = Array.from({ length: 12 }, () => []);
    for (const workout of workouts) {
      const workoutDate = workout.date.toDate();
      if (workoutDate.getFullYear() === currentYear) {
        byMonth[workoutDate.getMonth()].push(workout);
      }
    }
    return byMonth;
  }, [workouts, currentYear]);

  const workoutStats = useMemo(() => computeWorkoutStats(workouts), [workouts]);

  const handleMonthClick = useCallback((month: number) => {
    dispatchCalendar({ type: 'SELECT_MONTH', month });
  }, []);

  const handleDateClick = useCallback(
    (date: Date) => {
      const dayKey = format(date, 'yyyy-MM-dd');
      const dayWorkouts = workoutsByDay.get(dayKey) ?? [];
      if (dayWorkouts.length > 0) {
        dispatchSelection({ type: 'OPEN_DAY', date, workouts: dayWorkouts });
        onOpen();
      }
    },
    [workoutsByDay, onOpen]
  );

  const navigateMonth = useCallback((direction: 'prev' | 'next') => {
    dispatchCalendar({ type: 'NAVIGATE', direction });
  }, []);

  const handleDeleteWorkout = useCallback(
    (workout: Workout) => {
      dispatchSelection({ type: 'SET_WORKOUT_TO_DELETE', workout });
      onDeleteOpen();
    },
    [onDeleteOpen]
  );

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete) return;

    try {
      await deleteWorkout(workoutToDelete.id);

      setWorkouts(prev => prev.filter(w => w.id !== workoutToDelete.id));
      dispatchSelection({ type: 'REMOVE_WORKOUT', id: workoutToDelete.id });

      notificationService.workoutDeleted();

      dispatchSelection({ type: 'CLEAR_WORKOUT_TO_DELETE' });
      onDeleteClose();

      if (selectedWorkouts.length === 1) {
        onClose();
      }
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

  const setViewMode = useCallback((nextViewMode: ViewMode) => {
    dispatchCalendar({ type: 'SET_VIEW_MODE', viewMode: nextViewMode });
  }, []);

  return {
    viewMode,
    currentDate,
    currentYear,
    days,
    workoutsByMonth,
    workoutsByDay,
    todayInfo,
    workoutStats,
    cardBg,
    borderColor,
    mutedFg,
    workoutAccentFg,
    isMdUp,
    gridTransition,
    calendarGridKey,
    open,
    onClose,
    isDeleteOpen,
    onDeleteClose,
    cancelRef,
    selectedDate,
    selectedWorkouts,
    workoutToDelete,
    handleMonthClick,
    handleDateClick,
    navigateMonth,
    handleDeleteWorkout,
    confirmDeleteWorkout,
    setViewMode,
  };
}
