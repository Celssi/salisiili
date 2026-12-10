'use client';

import type { CSSProperties } from 'react';
import {
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  SimpleGrid,
  Badge,
  IconButton,
  useDisclosure,
} from '@chakra-ui/react';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  StatRoot,
  StatLabel,
  StatValueText,
  StatHelpText,
} from '@/components/ui/stat';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { ProgressRoot, ProgressBar } from '@/components/ui/progress';
import { toaster } from '@/components/ui/toaster-store';
import { notificationService } from '@/lib/notificationService';
import { useEffect, useRef, useCallback, useReducer } from 'react';
import { Award, Calendar, Trash2, BarChart3 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getAllUserExerciseStats,
  getExerciseProgressHistory,
  getUserWorkouts,
  getUserWorkoutsByDateRange,
  deleteWorkout,
} from '@/lib/firestore';
import { UserExerciseStats, Workout, DEFAULT_EXERCISES } from '@/types';
import {
  format,
  subWeeks,
  isAfter,
  startOfYear,
  endOfYear,
  startOfMonth,
  endOfMonth,
  eachMonthOfInterval,
} from 'date-fns';
import { fi } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import {
  ExerciseProgressChart,
  type ProgressData,
} from '@/components/ExerciseProgressChart';
import { exercisesLabel, setsLabel, workoutsLabel } from '@/lib/finnishPlural';

interface MonthlyStats {
  month: Date;
  workoutCount: number;
  totalVolume: number;
  avgDuration: number;
}

type TimePeriod = '4weeks' | 'year' | 'alltime';

interface DataState {
  exerciseStats: UserExerciseStats[];
  progressData: ProgressData[];
  recentWorkouts: Workout[];
  monthlyStats: MonthlyStats[];
  loading: boolean;
}

type DataAction =
  | { type: 'SET_EXERCISE_STATS'; payload: UserExerciseStats[] }
  | { type: 'SET_PROGRESS_DATA'; payload: ProgressData[] }
  | { type: 'SET_RECENT_WORKOUTS'; payload: Workout[] }
  | { type: 'SET_MONTHLY_STATS'; payload: MonthlyStats[] }
  | { type: 'REMOVE_WORKOUT'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean };

const initialDataState: DataState = {
  exerciseStats: [],
  progressData: [],
  recentWorkouts: [],
  monthlyStats: [],
  loading: true,
};

function dataReducer(state: DataState, action: DataAction): DataState {
  switch (action.type) {
    case 'SET_EXERCISE_STATS':
      return { ...state, exerciseStats: action.payload };
    case 'SET_PROGRESS_DATA':
      return { ...state, progressData: action.payload };
    case 'SET_RECENT_WORKOUTS':
      return { ...state, recentWorkouts: action.payload };
    case 'SET_MONTHLY_STATS':
      return { ...state, monthlyStats: action.payload };
    case 'REMOVE_WORKOUT':
      return {
        ...state,
        recentWorkouts: state.recentWorkouts.filter(
          w => w.id !== action.payload
        ),
      };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

interface UiState {
  selectedExercise: string;
  timePeriod: TimePeriod;
  selectedYear: number | null;
  currentYear: number | null;
  hoveredPoint: number | null;
  workoutToDelete: Workout | null;
}

type UiAction =
  | { type: 'SET_SELECTED_EXERCISE'; payload: string }
  | { type: 'SET_TIME_PERIOD'; payload: TimePeriod }
  | { type: 'SET_SELECTED_YEAR'; payload: number }
  | { type: 'SET_CURRENT_YEAR'; payload: number }
  | { type: 'SET_HOVERED_POINT'; payload: number | null }
  | { type: 'SET_WORKOUT_TO_DELETE'; payload: Workout | null };

const initialUiState: UiState = {
  selectedExercise: '',
  timePeriod: '4weeks',
  selectedYear: null,
  currentYear: null,
  hoveredPoint: null,
  workoutToDelete: null,
};

function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case 'SET_SELECTED_EXERCISE':
      return { ...state, selectedExercise: action.payload };
    case 'SET_TIME_PERIOD':
      return { ...state, timePeriod: action.payload };
    case 'SET_SELECTED_YEAR':
      return { ...state, selectedYear: action.payload };
    case 'SET_CURRENT_YEAR':
      return {
        ...state,
        currentYear: action.payload,
        selectedYear: state.selectedYear ?? action.payload,
      };
    case 'SET_HOVERED_POINT':
      return { ...state, hoveredPoint: action.payload };
    case 'SET_WORKOUT_TO_DELETE':
      return { ...state, workoutToDelete: action.payload };
    default:
      return state;
  }
}

function getExerciseName(exerciseId: string): string {
  const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
  return exercise?.name || exerciseId;
}

function calculateMonthlyStats(
  workouts: Workout[],
  year: number
): MonthlyStats[] {
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31);
  const months = eachMonthOfInterval({ start: yearStart, end: yearEnd });

  return months.map(month => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);

    const monthWorkouts = workouts.filter(workout => {
      const workoutDate = workout.date.toDate();
      return workoutDate >= monthStart && workoutDate <= monthEnd;
    });

    const totalVolume = monthWorkouts.reduce((total, workout) => {
      return (
        total +
        workout.exercises.reduce((exerciseTotal, exercise) => {
          return (
            exerciseTotal +
            exercise.sets.reduce((setTotal, set) => {
              return setTotal + (set.completed ? set.weight * set.reps : 0);
            }, 0)
          );
        }, 0)
      );
    }, 0);

    const workoutsWithDuration = monthWorkouts.filter(
      w => w.duration && w.duration > 0
    );
    const avgDuration =
      workoutsWithDuration.length > 0
        ? Math.round(
            workoutsWithDuration.reduce(
              (total, w) => total + (w.duration || 0),
              0
            ) / workoutsWithDuration.length
          )
        : 0;

    return {
      month,
      workoutCount: monthWorkouts.length,
      totalVolume,
      avgDuration,
    };
  });
}

function getPersonalRecords(
  exerciseStats: UserExerciseStats[]
): UserExerciseStats[] {
  return exerciseStats
    .toSorted((a, b) => b.maxWeight - a.maxWeight)
    .slice(0, 5);
}

function getTotalVolume(recentWorkouts: Workout[]): number {
  return recentWorkouts.reduce((total, workout) => {
    return (
      total +
      workout.exercises.reduce((exerciseTotal, exercise) => {
        return (
          exerciseTotal +
          exercise.sets.reduce((setTotal, set) => {
            return setTotal + (set.completed ? set.weight * set.reps : 0);
          }, 0)
        );
      }, 0)
    );
  }, 0);
}

function getAverageWorkoutDuration(recentWorkouts: Workout[]): number {
  const workoutsWithDuration = recentWorkouts.filter(
    w => w.duration && w.duration > 0
  );
  if (workoutsWithDuration.length === 0) return 0;

  return Math.round(
    workoutsWithDuration.reduce((total, w) => total + (w.duration || 0), 0) /
      workoutsWithDuration.length
  );
}

function getWorkoutFrequency(
  recentWorkouts: Workout[],
  timePeriod: TimePeriod
): number {
  if (timePeriod === '4weeks') {
    const fourWeeksAgo = subWeeks(new Date(), 4);
    const recentWorkoutsCount = recentWorkouts.filter(w =>
      isAfter(w.date.toDate(), fourWeeksAgo)
    ).length;
    return Math.round((recentWorkoutsCount / 4) * 10) / 10;
  }
  if (timePeriod === 'year') {
    return Math.round((recentWorkouts.length / 12) * 10) / 10;
  }
  const firstWorkout = recentWorkouts[recentWorkouts.length - 1];
  if (!firstWorkout) return 0;

  const monthsSinceFirst = Math.max(
    1,
    Math.ceil(
      (new Date().getTime() - firstWorkout.date.toDate().getTime()) /
        (1000 * 60 * 60 * 24 * 30)
    )
  );
  return Math.round((recentWorkouts.length / monthsSinceFirst) * 10) / 10;
}

function getTimePeriodLabel(
  timePeriod: TimePeriod,
  selectedYear: number | null
): string {
  if (timePeriod === '4weeks') return '4 vkossa';
  if (timePeriod === 'year') return `vuonna ${selectedYear}`;
  return 'kaikki';
}

function getFrequencyUnit(timePeriod: TimePeriod): string {
  if (timePeriod === '4weeks') return '/ viikko';
  return '/ kuukausi';
}

interface StatsSummaryProps {
  recentWorkouts: Workout[];
  exerciseStats: UserExerciseStats[];
  timePeriod: TimePeriod;
  selectedYear: number | null;
}

function StatsSummary({
  recentWorkouts,
  exerciseStats,
  timePeriod,
  selectedYear,
}: StatsSummaryProps) {
  const timePeriodLabel = getTimePeriodLabel(timePeriod, selectedYear);
  const frequencyUnit = getFrequencyUnit(timePeriod);

  return (
    <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
      <Card.Root>
        <Card.Body>
          <StatRoot w="full">
            <VStack gap={2} align="center" w="full" textAlign="center">
              <StatLabel>Treenit ({timePeriodLabel})</StatLabel>
              <Text fontSize="2xl" fontWeight="bold" lineHeight="shorter">
                {recentWorkouts.length}
              </Text>
              <StatHelpText>
                {getWorkoutFrequency(recentWorkouts, timePeriod)}{' '}
                {frequencyUnit}
              </StatHelpText>
            </VStack>
          </StatRoot>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body>
          <StatRoot w="full">
            <VStack gap={2} align="center" w="full" textAlign="center">
              <StatLabel>Kokonaisvolyymi</StatLabel>
              <Text fontSize="2xl" fontWeight="bold" lineHeight="shorter">
                {Math.round(getTotalVolume(recentWorkouts) / 1000)}k
              </Text>
              <StatHelpText>kg ({timePeriodLabel})</StatHelpText>
            </VStack>
          </StatRoot>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body>
          <StatRoot w="full">
            <VStack gap={2} align="center" w="full" textAlign="center">
              <StatLabel>Keskikesto</StatLabel>
              <Text fontSize="2xl" fontWeight="bold" lineHeight="shorter">
                {getAverageWorkoutDuration(recentWorkouts)}
              </Text>
              <StatHelpText>minuuttia</StatHelpText>
            </VStack>
          </StatRoot>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body>
          <StatRoot w="full">
            <VStack gap={2} align="center" w="full" textAlign="center">
              <StatLabel>Liikkeitä harjoitettu</StatLabel>
              <Text fontSize="2xl" fontWeight="bold" lineHeight="shorter">
                {exerciseStats.length}
              </Text>
              <StatHelpText>eri liikettä</StatHelpText>
            </VStack>
          </StatRoot>
        </Card.Body>
      </Card.Root>
    </SimpleGrid>
  );
}

interface PersonalRecordsListProps {
  records: UserExerciseStats[];
}

function PersonalRecordsList({ records }: PersonalRecordsListProps) {
  const mutedFg = useColorModeValue('gray.600', 'gray.300');
  return (
    <Card.Root>
      <Card.Header>
        <HStack gap={2}>
          <Award size={20} />
          <Heading size="md">Henkilökohtaiset ennätykset</Heading>
        </HStack>
      </Card.Header>
      <Card.Body>
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {records.map(stat => (
            <Card.Root key={stat.exerciseId} variant="outline">
              <Card.Body>
                <VStack gap={2} align="start">
                  <Text fontWeight="semibold" fontSize="sm">
                    {getExerciseName(stat.exerciseId)}
                  </Text>
                  <HStack gap={2}>
                    <Text fontSize="2xl" fontWeight="bold" color="green.500">
                      {stat.maxWeight}
                    </Text>
                    <Text fontSize="sm" color={mutedFg}>
                      kg
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color={mutedFg}>
                    {format(stat.lastWorkoutDate.toDate(), 'dd.MM.yyyy', {
                      locale: fi,
                    })}
                  </Text>
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </SimpleGrid>
      </Card.Body>
    </Card.Root>
  );
}

interface VolumeStatsProps {
  monthlyStats: MonthlyStats[];
  selectedYear: number;
}

function VolumeStats({ monthlyStats, selectedYear }: VolumeStatsProps) {
  const mutedFg = useColorModeValue('gray.600', 'gray.300');

  if (monthlyStats.length === 0) return null;

  return (
    <Card.Root>
      <Card.Header>
        <HStack gap={2}>
          <Calendar size={20} />
          <Heading size="md">
            Kuukausittainen yhteenveto - {selectedYear}
          </Heading>
        </HStack>
      </Card.Header>
      <Card.Body>
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {monthlyStats.map(monthStat => (
            <Card.Root key={monthStat.month.getMonth()} variant="outline">
              <Card.Body>
                <VStack gap={3} align="stretch">
                  <Text fontWeight="semibold" color="blue.700">
                    {format(monthStat.month, 'MMMM', { locale: fi })}
                  </Text>

                  <SimpleGrid columns={2} gap={2} fontSize="sm">
                    <VStack align="start" gap={1}>
                      <Text color={mutedFg}>Treenit</Text>
                      <Text fontWeight="bold" fontSize="lg">
                        {monthStat.workoutCount}
                      </Text>
                    </VStack>

                    <VStack align="start" gap={1}>
                      <Text color={mutedFg}>Volyymi</Text>
                      <Text fontWeight="bold" fontSize="lg">
                        {Math.round(monthStat.totalVolume / 1000)}k
                      </Text>
                      <Text fontSize="xs" color={mutedFg}>
                        kg
                      </Text>
                    </VStack>

                    {monthStat.avgDuration > 0 && (
                      <VStack align="start" gap={1}>
                        <Text color={mutedFg}>Keskim. kesto</Text>
                        <Text fontWeight="bold" fontSize="lg">
                          {monthStat.avgDuration}
                        </Text>
                        <Text fontSize="xs" color={mutedFg}>
                          min
                        </Text>
                      </VStack>
                    )}
                  </SimpleGrid>

                  <ProgressRoot
                    value={Math.min(100, (monthStat.workoutCount / 15) * 100)}
                    colorPalette="blue"
                    size="sm"
                    bg="gray.100"
                  >
                    <ProgressBar />
                  </ProgressRoot>
                  <Text fontSize="xs" color={mutedFg} textAlign="center">
                    {monthStat.workoutCount > 0
                      ? `${workoutsLabel(Math.round((monthStat.workoutCount / 4.3) * 10) / 10)}/viikko`
                      : 'Ei treenejä'}
                  </Text>
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </SimpleGrid>
      </Card.Body>
    </Card.Root>
  );
}

function useStatsSelectStyles() {
  const selectChevronLight = `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`;
  const selectChevronDark = `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`;

  const selectStylePeriod = useColorModeValue<CSSProperties>(
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #e2e8f0',
      borderRadius: '6px',
      width: '140px',
      fontSize: '14px',
      backgroundColor: '#ffffff',
      color: '#111827',
      appearance: 'none',
      backgroundImage: selectChevronLight,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    },
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #4b5563',
      borderRadius: '6px',
      width: '140px',
      fontSize: '14px',
      backgroundColor: '#2d343e',
      color: '#f3f4f6',
      appearance: 'none',
      backgroundImage: selectChevronDark,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    }
  );

  const selectStyleYear = useColorModeValue<CSSProperties>(
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #e2e8f0',
      borderRadius: '6px',
      width: '100px',
      fontSize: '14px',
      backgroundColor: '#ffffff',
      color: '#111827',
      appearance: 'none',
      backgroundImage: selectChevronLight,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    },
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #4b5563',
      borderRadius: '6px',
      width: '100px',
      fontSize: '14px',
      backgroundColor: '#2d343e',
      color: '#f3f4f6',
      appearance: 'none',
      backgroundImage: selectChevronDark,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    }
  );

  const selectStyleExercise = useColorModeValue<CSSProperties>(
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #e2e8f0',
      borderRadius: '6px',
      width: '250px',
      fontSize: '14px',
      backgroundColor: '#ffffff',
      color: '#111827',
      appearance: 'none',
      backgroundImage: selectChevronLight,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    },
    {
      padding: '8px 12px',
      paddingRight: '48px',
      border: '1px solid #4b5563',
      borderRadius: '6px',
      width: '250px',
      fontSize: '14px',
      backgroundColor: '#2d343e',
      color: '#f3f4f6',
      appearance: 'none',
      backgroundImage: selectChevronDark,
      backgroundPosition: 'right 12px center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '16px',
    }
  );

  return { selectStylePeriod, selectStyleYear, selectStyleExercise };
}

interface StatsViewToolbarProps {
  timePeriod: TimePeriod;
  selectedYear: number | null;
  yearOptions: number[];
  selectStylePeriod: CSSProperties;
  selectStyleYear: CSSProperties;
  onTimePeriodChange: (period: TimePeriod) => void;
  onYearChange: (year: number) => void;
}

function StatsViewToolbar({
  timePeriod,
  selectedYear,
  yearOptions,
  selectStylePeriod,
  selectStyleYear,
  onTimePeriodChange,
  onYearChange,
}: StatsViewToolbarProps) {
  return (
    <HStack
      justify="space-between"
      align="center"
      w="full"
      flexWrap="wrap"
      gap={4}
    >
      <PageHeading
        icon={BarChart3}
        stackProps={{
          w: { base: 'full', md: 'auto' },
          justify: { base: 'center', md: 'flex-start' },
        }}
      >
        Tilastot
      </PageHeading>
      <HStack gap={4}>
        <select
          aria-label="Aikajakso"
          value={timePeriod}
          onChange={e => onTimePeriodChange(e.target.value as TimePeriod)}
          style={selectStylePeriod}
        >
          <option value="4weeks">4 viikkoa</option>
          <option value="year">Vuosi</option>
          <option value="alltime">Kaikki</option>
        </select>
        {timePeriod === 'year' && selectedYear != null && (
          <select
            aria-label="Vuosi"
            value={selectedYear}
            onChange={e => onYearChange(parseInt(e.target.value))}
            style={selectStyleYear}
          >
            {yearOptions.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        )}
      </HStack>
    </HStack>
  );
}

interface RecentWorkoutsListProps {
  workouts: Workout[];
  onDeleteWorkout: (workout: Workout) => void;
}

function RecentWorkoutsList({
  workouts,
  onDeleteWorkout,
}: RecentWorkoutsListProps) {
  const mutedFg = useColorModeValue('gray.600', 'gray.300');

  return (
    <Card.Root>
      <Card.Header>
        <HStack gap={2}>
          <Calendar size={20} />
          <Heading size="md">Viimeisimmät treenit</Heading>
        </HStack>
      </Card.Header>
      <Card.Body>
        <VStack gap={3} align="stretch">
          {workouts.slice(0, 5).map(workout => (
            <Card.Root key={workout.id} variant="outline" size="sm">
              <Card.Body py={3}>
                <HStack justify="space-between">
                  <VStack align="start" gap={1}>
                    <Text fontSize="sm" fontWeight="semibold">
                      {format(workout.date.toDate(), 'EEEE dd.MM.yyyy', {
                        locale: fi,
                      })}
                    </Text>
                    <HStack gap={4} fontSize="xs" color={mutedFg}>
                      <Text>{exercisesLabel(workout.exercises.length)}</Text>
                      {workout.duration && <Text>{workout.duration} min</Text>}
                    </HStack>
                  </VStack>
                  <VStack align="end" gap={1}>
                    <HStack gap={2}>
                      <Badge
                        colorPalette={workout.completed ? 'green' : 'yellow'}
                        size="sm"
                      >
                        {workout.completed ? 'Valmis' : 'Kesken'}
                      </Badge>
                      <IconButton
                        aria-label={`Poista treeni ${format(
                          workout.date.toDate(),
                          'd.M.yyyy'
                        )}`}
                        size="sm"
                        minW="44px"
                        minH="44px"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => onDeleteWorkout(workout)}
                      >
                        <Trash2 size={16} aria-hidden />
                      </IconButton>
                    </HStack>
                    <Text fontSize="xs" color={mutedFg}>
                      {setsLabel(
                        workout.exercises.reduce(
                          (total, ex) =>
                            total + ex.sets.filter(set => set.completed).length,
                          0
                        )
                      )}
                    </Text>
                  </VStack>
                </HStack>
              </Card.Body>
            </Card.Root>
          ))}
        </VStack>
      </Card.Body>
    </Card.Root>
  );
}

export default function StatsView() {
  const { user } = useAuth();
  const [dataState, dispatchData] = useReducer(dataReducer, initialDataState);
  const [uiState, dispatchUi] = useReducer(uiReducer, initialUiState);
  const { exerciseStats, progressData, recentWorkouts, monthlyStats, loading } =
    dataState;
  const {
    selectedExercise,
    timePeriod,
    selectedYear,
    currentYear,
    hoveredPoint,
    workoutToDelete,
  } = uiState;
  const {
    open: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const mutedFg = useColorModeValue('gray.600', 'gray.300');

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  useEffect(() => {
    dispatchUi({
      type: 'SET_CURRENT_YEAR',
      payload: new Date().getFullYear(),
    });
  }, []);

  const { selectStylePeriod, selectStyleYear, selectStyleExercise } =
    useStatsSelectStyles();

  const loadProgressData = useCallback(
    async (exerciseId: string) => {
      if (!user?.email) return;

      try {
        const history = await getExerciseProgressHistory(
          user.email,
          exerciseId,
          20
        );
        dispatchData({
          type: 'SET_PROGRESS_DATA',
          payload: history.map(item => ({
            date: item.date.toDate(),
            weight: item.maxWeight,
          })),
        });
      } catch (error) {
        console.error('Error loading progress data:', error);
      }
    },
    [user?.email]
  );

  const loadStats = useCallback(async (): Promise<(() => void) | void> => {
    if (!user?.email) return;
    if (timePeriod === 'year' && selectedYear == null) return;

    try {
      const [stats] = await Promise.all([getAllUserExerciseStats(user.email)]);

      dispatchData({ type: 'SET_EXERCISE_STATS', payload: stats });
      if (stats.length > 0 && !selectedExercise) {
        dispatchUi({
          type: 'SET_SELECTED_EXERCISE',
          payload: stats[0].exerciseId,
        });
      }

      if (timePeriod === '4weeks') {
        const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
          const recent = allWorkouts
            .filter(w => isAfter(w.date.toDate(), subWeeks(new Date(), 4)))
            .slice(0, 20);
          dispatchData({ type: 'SET_RECENT_WORKOUTS', payload: recent });
        });
        dispatchData({ type: 'SET_LOADING', payload: false });
        return unsubscribe;
      }

      if (timePeriod === 'year') {
        const year = selectedYear!;
        const startDate = Timestamp.fromDate(startOfYear(new Date(year, 0, 1)));
        const endDate = Timestamp.fromDate(endOfYear(new Date(year, 11, 31)));
        const workouts = await getUserWorkoutsByDateRange(
          user.email,
          startDate,
          endDate
        );
        dispatchData({ type: 'SET_RECENT_WORKOUTS', payload: workouts });
        dispatchData({
          type: 'SET_MONTHLY_STATS',
          payload: calculateMonthlyStats(workouts, year),
        });
      } else {
        const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
          dispatchData({ type: 'SET_RECENT_WORKOUTS', payload: allWorkouts });
        });
        dispatchData({ type: 'SET_LOADING', payload: false });
        return unsubscribe;
      }

      dispatchData({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      console.error('Error loading stats:', error);
      dispatchData({ type: 'SET_LOADING', payload: false });
    }
  }, [user?.email, timePeriod, selectedYear, selectedExercise]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    const t = window.setTimeout(() => {
      loadStats().then(unsub => {
        if (cancelled) {
          if (typeof unsub === 'function') unsub();
          return;
        }
        if (typeof unsub === 'function') unsubscribe = unsub;
      });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
      unsubscribe?.();
    };
  }, [loadStats]);

  useEffect(() => {
    if (!selectedExercise) return;
    const t = window.setTimeout(() => {
      void loadProgressData(selectedExercise);
    }, 0);
    return () => clearTimeout(t);
  }, [selectedExercise, loadProgressData]);

  const handleDeleteWorkout = (workout: Workout) => {
    dispatchUi({ type: 'SET_WORKOUT_TO_DELETE', payload: workout });
    onDeleteOpen();
  };

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete) return;

    try {
      await deleteWorkout(workoutToDelete.id);
      dispatchData({
        type: 'REMOVE_WORKOUT',
        payload: workoutToDelete.id,
      });
      notificationService.workoutDeleted();
      dispatchUi({ type: 'SET_WORKOUT_TO_DELETE', payload: null });
      onDeleteClose();
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

  const yearOptions =
    currentYear != null
      ? Array.from({ length: 5 }, (_, i) => currentYear - i)
      : [];

  if (loading) {
    return (
      <Container {...PAGE_CONTAINER_PROPS}>
        <VStack gap={6}>
          <PageHeading icon={BarChart3}>Tilastot</PageHeading>
          <Text>Ladataan tilastoja...</Text>
        </VStack>
      </Container>
    );
  }

  if (exerciseStats.length === 0) {
    return (
      <Container {...PAGE_CONTAINER_PROPS}>
        <VStack gap={6}>
          <PageHeading icon={BarChart3}>Tilastot</PageHeading>
          <Card.Root textAlign="center" p={8}>
            <Card.Body>
              <VStack gap={4}>
                <Text fontSize="lg" color={mutedFg}>
                  Ei tilastoja saatavilla
                </Text>
                <Text fontSize="sm" color={mutedFg}>
                  Suorita muutama treeni nähdäksesi tilastot täällä
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>
        </VStack>
      </Container>
    );
  }

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={6} align="stretch">
        <StatsViewToolbar
          timePeriod={timePeriod}
          selectedYear={selectedYear}
          yearOptions={yearOptions}
          selectStylePeriod={selectStylePeriod}
          selectStyleYear={selectStyleYear}
          onTimePeriodChange={period =>
            dispatchUi({ type: 'SET_TIME_PERIOD', payload: period })
          }
          onYearChange={year =>
            dispatchUi({ type: 'SET_SELECTED_YEAR', payload: year })
          }
        />

        <StatsSummary
          recentWorkouts={recentWorkouts}
          exerciseStats={exerciseStats}
          timePeriod={timePeriod}
          selectedYear={selectedYear}
        />

        <PersonalRecordsList records={getPersonalRecords(exerciseStats)} />

        {timePeriod === 'year' && selectedYear != null && (
          <VolumeStats
            monthlyStats={monthlyStats}
            selectedYear={selectedYear}
          />
        )}

        <ExerciseProgressChart
          progressData={progressData}
          exerciseStats={exerciseStats}
          selectedExercise={selectedExercise}
          onSelectExercise={exerciseId =>
            dispatchUi({
              type: 'SET_SELECTED_EXERCISE',
              payload: exerciseId,
            })
          }
          selectStyleExercise={selectStyleExercise}
          hoveredPoint={hoveredPoint}
          onHoverPoint={index =>
            dispatchUi({ type: 'SET_HOVERED_POINT', payload: index })
          }
        />

        <RecentWorkoutsList
          workouts={recentWorkouts}
          onDeleteWorkout={handleDeleteWorkout}
        />
      </VStack>

      <DestructiveConfirmDialog
        open={isDeleteOpen}
        onOpenChange={({ open }) => !open && onDeleteClose()}
        title="Poista treeni"
        cancelRef={cancelRef}
        onCancel={onDeleteClose}
        onConfirm={confirmDeleteWorkout}
      >
        Haluatko varmasti poistaa tämän treenin? Tätä toimintoa ei voi
        peruuttaa.
        {workoutToDelete && (
          <Text mt={2} fontSize="sm" color={mutedFg}>
            Treeni: {exercisesLabel(workoutToDelete.exercises.length)},{' '}
            {format(workoutToDelete.date.toDate(), 'dd.MM.yyyy HH:mm', {
              locale: fi,
            })}
          </Text>
        )}
      </DestructiveConfirmDialog>
    </Container>
  );
}
