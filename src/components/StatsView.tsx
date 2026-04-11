'use client';

import type { CSSProperties } from 'react';
import {
  Box,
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
  StatUpTrend,
  StatDownTrend,
} from '@/components/ui/stat';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { ProgressRoot, ProgressBar } from '@/components/ui/progress';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef } from 'react';
import { TrendingUp, Award, Calendar, Trash2, BarChart3 } from 'lucide-react';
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
import {
  PageHeading,
  PAGE_CONTAINER_PROPS,
} from '@/components/ui/page-heading';

interface ProgressData {
  date: Date;
  weight: number;
}

interface MonthlyStats {
  month: Date;
  workoutCount: number;
  totalVolume: number;
  avgDuration: number;
}

type TimePeriod = '4weeks' | 'year' | 'alltime';

export default function StatsView() {
  const { user } = useAuth();
  const [exerciseStats, setExerciseStats] = useState<UserExerciseStats[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [recentWorkouts, setRecentWorkouts] = useState<Workout[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('4weeks');
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear()
  );
  const [loading, setLoading] = useState(true);
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const {
    open: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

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

  const chartCardBg = useColorModeValue('white', 'gray.800');
  const chartCardBorder = useColorModeValue('gray.200', 'gray.600');
  const chartGridStroke = useColorModeValue('#f1f5f9', '#3d4554');
  const chartAxisFill = useColorModeValue('#64748b', '#cbd5e1');
  const chartStrongFill = useColorModeValue('#1a202c', '#f1f5f9');
  const chartPointCenterFill = useColorModeValue('#ffffff', '#2d343e');
  const chartLabelRectFill = useColorModeValue('#ffffff', '#2d343e');
  const chartLabelRectStroke = useColorModeValue('#e2e8f0', '#4b5563');
  const chartTooltipFill = useColorModeValue(
    'rgba(26, 32, 44, 0.95)',
    'rgba(30, 35, 42, 0.98)'
  );
  const progressCaptionColor = useColorModeValue('gray.600', 'gray.300');
  const chartEmptyTitleColor = useColorModeValue('gray.500', 'gray.300');
  const chartEmptySubColor = useColorModeValue('gray.400', 'gray.400');

  const calculateMonthlyStats = (
    workouts: Workout[],
    year: number
  ): MonthlyStats[] => {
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
  };

  const loadProgressData = async (exerciseId: string) => {
    if (!user?.email) return;

    try {
      const history = await getExerciseProgressHistory(
        user.email,
        exerciseId,
        20
      );
      const progressData = history.map(item => ({
        date: item.date.toDate(),
        weight: item.maxWeight,
      }));
      setProgressData(progressData);
    } catch (error) {
      console.error('Error loading progress data:', error);
    }
  };

  const loadStats = async (): Promise<(() => void) | void> => {
    if (!user?.email) return;

    try {
      const [stats] = await Promise.all([getAllUserExerciseStats(user.email)]);

      setExerciseStats(stats);
      if (stats.length > 0 && !selectedExercise) {
        setSelectedExercise(stats[0].exerciseId);
      }

      // Load workouts based on selected time period
      let workouts: Workout[] = [];

      if (timePeriod === '4weeks') {
        const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
          const recent = allWorkouts
            .filter(w => isAfter(w.date.toDate(), subWeeks(new Date(), 4)))
            .slice(0, 20);
          setRecentWorkouts(recent);
        });
        setLoading(false);
        return unsubscribe;
      } else if (timePeriod === 'year') {
        const startDate = Timestamp.fromDate(
          startOfYear(new Date(selectedYear, 0, 1))
        );
        const endDate = Timestamp.fromDate(
          endOfYear(new Date(selectedYear, 11, 31))
        );
        workouts = await getUserWorkoutsByDateRange(
          user.email,
          startDate,
          endDate
        );
        setRecentWorkouts(workouts);

        // Calculate monthly stats for the year
        const monthlyData = calculateMonthlyStats(workouts, selectedYear);
        setMonthlyStats(monthlyData);
      } else {
        // alltime
        const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
          setRecentWorkouts(allWorkouts);
        });
        setLoading(false);
        return unsubscribe;
      }

      setLoading(false);
    } catch (error) {
      console.error('Error loading stats:', error);
      setLoading(false);
    }
  };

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
  }, [user, timePeriod, selectedYear]);

  useEffect(() => {
    if (!selectedExercise) return;
    const t = window.setTimeout(() => {
      void loadProgressData(selectedExercise);
    }, 0);
    return () => clearTimeout(t);
  }, [selectedExercise, user]);

  const getExerciseName = (exerciseId: string): string => {
    const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
    return exercise?.name || exerciseId;
  };

  const calculateWeightIncrease = (): number => {
    const progress = progressData;
    if (progress.length < 2) return 0;

    const firstWeight = progress[0].weight;
    const lastWeight = progress[progress.length - 1].weight;
    return lastWeight - firstWeight;
  };

  const getPersonalRecords = (): UserExerciseStats[] => {
    return exerciseStats.sort((a, b) => b.maxWeight - a.maxWeight).slice(0, 5);
  };

  const getTotalVolume = (): number => {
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
  };

  const getAverageWorkoutDuration = (): number => {
    const workoutsWithDuration = recentWorkouts.filter(
      w => w.duration && w.duration > 0
    );
    if (workoutsWithDuration.length === 0) return 0;

    return Math.round(
      workoutsWithDuration.reduce((total, w) => total + (w.duration || 0), 0) /
        workoutsWithDuration.length
    );
  };

  const getWorkoutFrequency = (): number => {
    if (timePeriod === '4weeks') {
      const fourWeeksAgo = subWeeks(new Date(), 4);
      const recentWorkoutsCount = recentWorkouts.filter(w =>
        isAfter(w.date.toDate(), fourWeeksAgo)
      ).length;
      return Math.round((recentWorkoutsCount / 4) * 10) / 10; // per week
    } else if (timePeriod === 'year') {
      return Math.round((recentWorkouts.length / 12) * 10) / 10; // per month
    } else {
      // For alltime, calculate per month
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
  };

  const handleDeleteWorkout = (workout: Workout) => {
    setWorkoutToDelete(workout);
    onDeleteOpen();
  };

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete) return;

    try {
      await deleteWorkout(workoutToDelete.id);

      // Update the recent workouts list by removing the deleted workout
      setRecentWorkouts(prev => prev.filter(w => w.id !== workoutToDelete.id));

      notificationService.workoutDeleted();

      setWorkoutToDelete(null);
      onDeleteClose();
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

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
                <Text fontSize="lg" color="gray.600">
                  Ei tilastoja saatavilla
                </Text>
                <Text fontSize="sm" color="gray.500">
                  Suorita muutama treeni nähdäksesi tilastot täällä
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>
        </VStack>
      </Container>
    );
  }

  const getTimePeriodLabel = (): string => {
    if (timePeriod === '4weeks') return '4 vkossa';
    if (timePeriod === 'year') return `vuonna ${selectedYear}`;
    return 'kaikki';
  };

  const getFrequencyUnit = (): string => {
    if (timePeriod === '4weeks') return '/ viikko';
    if (timePeriod === 'year') return '/ kuukausi';
    return '/ kuukausi';
  };

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={6} align="stretch">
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
              value={timePeriod}
              onChange={e => setTimePeriod(e.target.value as TimePeriod)}
              style={selectStylePeriod}
            >
              <option value="4weeks">4 viikkoa</option>
              <option value="year">Vuosi</option>
              <option value="alltime">Kaikki</option>
            </select>
            {timePeriod === 'year' && (
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(parseInt(e.target.value))}
                style={selectStyleYear}
              >
                {Array.from(
                  { length: 5 },
                  (_, i) => new Date().getFullYear() - i
                ).map(year => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            )}
          </HStack>
        </HStack>

        {/* Overall Stats */}
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
          <Card.Root>
            <Card.Body>
              <StatRoot w="full">
                <VStack gap={2} align="center" w="full" textAlign="center">
                  <StatLabel>Treenit ({getTimePeriodLabel()})</StatLabel>
                  <Text fontSize="2xl" fontWeight="bold" lineHeight="shorter">
                    {recentWorkouts.length}
                  </Text>
                  <StatHelpText>
                    {getWorkoutFrequency()} {getFrequencyUnit()}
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
                    {Math.round(getTotalVolume() / 1000)}k
                  </Text>
                  <StatHelpText>kg ({getTimePeriodLabel()})</StatHelpText>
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
                    {getAverageWorkoutDuration()}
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

        {/* Personal Records */}
        <Card.Root>
          <Card.Header>
            <HStack gap={2}>
              <Award size={20} />
              <Heading size="md">Henkilökohtaiset ennätykset</Heading>
            </HStack>
          </Card.Header>
          <Card.Body>
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
              {getPersonalRecords().map(stat => (
                <Card.Root key={stat.exerciseId} variant="outline">
                  <Card.Body>
                    <VStack gap={2} align="start">
                      <Text fontWeight="semibold" fontSize="sm">
                        {getExerciseName(stat.exerciseId)}
                      </Text>
                      <HStack gap={2}>
                        <Text
                          fontSize="2xl"
                          fontWeight="bold"
                          color="green.500"
                        >
                          {stat.maxWeight}
                        </Text>
                        <Text fontSize="sm" color="gray.500">
                          kg
                        </Text>
                      </HStack>
                      <Text fontSize="xs" color="gray.500">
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

        {/* Monthly Breakdown for Year View */}
        {timePeriod === 'year' && monthlyStats.length > 0 && (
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
                        <Text fontWeight="semibold" color="blue.600">
                          {format(monthStat.month, 'MMMM', { locale: fi })}
                        </Text>

                        <SimpleGrid columns={2} gap={2} fontSize="sm">
                          <VStack align="start" gap={1}>
                            <Text color="gray.600">Treenit</Text>
                            <Text fontWeight="bold" fontSize="lg">
                              {monthStat.workoutCount}
                            </Text>
                          </VStack>

                          <VStack align="start" gap={1}>
                            <Text color="gray.600">Volyymi</Text>
                            <Text fontWeight="bold" fontSize="lg">
                              {Math.round(monthStat.totalVolume / 1000)}k
                            </Text>
                            <Text fontSize="xs" color="gray.500">
                              kg
                            </Text>
                          </VStack>

                          {monthStat.avgDuration > 0 && (
                            <>
                              <VStack align="start" gap={1}>
                                <Text color="gray.600">Keskim. kesto</Text>
                                <Text fontWeight="bold" fontSize="lg">
                                  {monthStat.avgDuration}
                                </Text>
                                <Text fontSize="xs" color="gray.500">
                                  min
                                </Text>
                              </VStack>
                            </>
                          )}
                        </SimpleGrid>

                        <ProgressRoot
                          value={Math.min(
                            100,
                            (monthStat.workoutCount / 15) * 100
                          )}
                          colorPalette="blue"
                          size="sm"
                          bg="gray.100"
                        >
                          <ProgressBar />
                        </ProgressRoot>
                        <Text fontSize="xs" color="gray.500" textAlign="center">
                          {monthStat.workoutCount > 0
                            ? `${Math.round((monthStat.workoutCount / 4.3) * 10) / 10} treeniä/viikko`
                            : 'Ei treenejä'}
                        </Text>
                      </VStack>
                    </Card.Body>
                  </Card.Root>
                ))}
              </SimpleGrid>
            </Card.Body>
          </Card.Root>
        )}

        {/* Progress Chart */}
        <Card.Root>
          <Card.Header>
            <HStack justify="space-between" align="center">
              <HStack gap={2}>
                <TrendingUp size={20} />
                <Heading size="md">Kehitys</Heading>
              </HStack>
              <select
                value={selectedExercise}
                onChange={e => setSelectedExercise(e.target.value)}
                style={selectStyleExercise}
              >
                {exerciseStats.map(stat => (
                  <option key={stat.exerciseId} value={stat.exerciseId}>
                    {getExerciseName(stat.exerciseId)}
                  </option>
                ))}
              </select>
            </HStack>
          </Card.Header>
          <Card.Body>
            {progressData.length > 0 ? (
              <VStack gap={4} align="stretch">
                <HStack gap={4}>
                  <StatRoot size="sm">
                    <StatLabel>Nykyinen paino</StatLabel>
                    <StatValueText>
                      {progressData[progressData.length - 1]?.weight || 0}kg
                    </StatValueText>
                  </StatRoot>
                  <StatRoot size="sm">
                    <StatLabel>Kehitys</StatLabel>
                    <StatValueText>
                      <HStack gap={1}>
                        {calculateWeightIncrease() >= 0 ? (
                          <StatUpTrend />
                        ) : (
                          <StatDownTrend />
                        )}
                        <Text>
                          {Math.abs(calculateWeightIncrease())}
                          kg
                        </Text>
                      </HStack>
                    </StatValueText>
                    <StatHelpText>{progressData.length} treeniä</StatHelpText>
                  </StatRoot>
                </HStack>

                <Box>
                  <Text fontSize="sm" color={progressCaptionColor} mb={4}>
                    Painokehitys viimeisten {progressData.length} treenin
                    aikana:
                  </Text>
                  {progressData.length > 1 ? (
                    <Box
                      position="relative"
                      bg={chartCardBg}
                      borderRadius="xl"
                      border="1px solid"
                      borderColor={chartCardBorder}
                      p={4}
                      shadow="sm"
                      height={{ base: '200px', md: '280px' }}
                    >
                      <svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 500 280"
                        role="img"
                        aria-labelledby="chart-title"
                        aria-describedby="chart-description"
                        style={{
                          overflow: 'visible',
                        }}
                      >
                        <title id="chart-title">Painokehityskaavio</title>
                        <desc id="chart-description">
                          Kaavio näyttää painokehityksen {progressData.length}{' '}
                          viimeisimmän treenin aikana. Pienin paino:{' '}
                          {Math.min(
                            ...progressData.slice(-10).map(d => d.weight)
                          )}
                          kg, suurin paino:{' '}
                          {Math.max(
                            ...progressData.slice(-10).map(d => d.weight)
                          )}
                          kg.
                        </desc>
                        <defs>
                          {/* Gradient for the line */}
                          <linearGradient
                            id="lineGradient"
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="0%"
                          >
                            <stop offset="0%" stopColor="#4299e1" />
                            <stop offset="100%" stopColor="#38a169" />
                          </linearGradient>

                          {/* Gradient for the area under the line */}
                          <linearGradient
                            id="areaGradient"
                            x1="0%"
                            y1="0%"
                            x2="0%"
                            y2="100%"
                          >
                            <stop
                              offset="0%"
                              stopColor="#4299e1"
                              stopOpacity="0.3"
                            />
                            <stop
                              offset="100%"
                              stopColor="#38a169"
                              stopOpacity="0.1"
                            />
                          </linearGradient>

                          {/* Drop shadow filter */}
                          <filter
                            id="dropShadow"
                            x="-50%"
                            y="-50%"
                            width="200%"
                            height="200%"
                          >
                            <feDropShadow
                              dx="0"
                              dy="2"
                              stdDeviation="3"
                              floodColor="#000000"
                              floodOpacity="0.1"
                            />
                          </filter>
                        </defs>

                        {/* Chart data */}
                        {(() => {
                          const chartData = progressData.slice(-10);
                          const minWeight = Math.min(
                            ...chartData.map(d => d.weight)
                          );
                          const maxWeight = Math.max(
                            ...chartData.map(d => d.weight)
                          );
                          const weightRange = maxWeight - minWeight || 1;
                          const padding = Math.max(weightRange * 0.15, 2); // Minimum 2kg padding
                          const adjustedMin = Math.max(0, minWeight - padding);
                          const adjustedMax = maxWeight + padding;
                          const adjustedRange = adjustedMax - adjustedMin;

                          // Chart dimensions maximized for full space usage
                          const chartLeft = 75; // Maximum margin for Y-axis labels
                          const chartRight = 490; // Use almost full width
                          const chartTop = 20; // Minimal top margin for title
                          const chartBottom = 250; // Use maximum height, minimal space for dates
                          const chartWidth = chartRight - chartLeft;
                          const chartHeight = chartBottom - chartTop;

                          const points = chartData.map((data, index) => {
                            const x =
                              chartLeft +
                              (index / Math.max(chartData.length - 1, 1)) *
                                chartWidth;
                            const y =
                              chartBottom -
                              ((data.weight - adjustedMin) / adjustedRange) *
                                chartHeight;
                            return {
                              x,
                              y,
                              weight: data.weight,
                              date: data.date,
                            };
                          });

                          // Create smooth curve path using quadratic curves
                          const createSmoothPath = (
                            points: Array<{
                              x: number;
                              y: number;
                              weight: number;
                              date: Date;
                            }>
                          ) => {
                            if (points.length < 2) return '';

                            let path = `M ${points[0].x} ${points[0].y}`;

                            for (let i = 1; i < points.length; i++) {
                              const prev = points[i - 1];
                              const curr = points[i];
                              const controlX = (prev.x + curr.x) / 2;
                              path += ` Q ${controlX} ${prev.y} ${curr.x} ${curr.y}`;
                            }

                            return path;
                          };

                          const pathData = createSmoothPath(points);

                          // Create area path for gradient fill
                          const areaPath =
                            pathData +
                            ` L ${points[points.length - 1].x} ${chartBottom}` +
                            ` L ${points[0].x} ${chartBottom} Z`;

                          // Generate grid lines with smart increments
                          const gridLines = [];

                          // Calculate appropriate increment based on range
                          const range = adjustedMax - adjustedMin;
                          let increment;
                          if (range <= 5) increment = 0.5;
                          else if (range <= 10) increment = 1;
                          else if (range <= 20) increment = 2;
                          else increment = 5;

                          // Round min and max to appropriate increment
                          const roundedMin =
                            Math.floor(adjustedMin / increment) * increment;
                          const roundedMax =
                            Math.ceil(adjustedMax / increment) * increment;

                          // Create grid lines with limited count (max 6-8 lines)
                          for (
                            let weight = roundedMin;
                            weight <= roundedMax;
                            weight += increment
                          ) {
                            const y =
                              chartBottom -
                              ((weight - adjustedMin) / adjustedRange) *
                                chartHeight;
                            if (y >= chartTop && y <= chartBottom) {
                              gridLines.push({ y, weight });
                            }
                          }

                          return (
                            <>
                              {/* Grid lines */}
                              {gridLines.map((line, i) => (
                                <g key={i}>
                                  <line
                                    x1={chartLeft}
                                    y1={line.y}
                                    x2={chartRight}
                                    y2={line.y}
                                    stroke={chartGridStroke}
                                    strokeWidth="1"
                                    strokeDasharray={
                                      i === 0 || i === gridLines.length - 1
                                        ? '0'
                                        : '2,2'
                                    }
                                  />
                                  {/* Y-axis labels */}
                                  <text
                                    x={chartLeft - 25}
                                    y={line.y + 3}
                                    textAnchor="end"
                                    fontSize="10"
                                    fill={chartAxisFill}
                                    fontWeight="500"
                                  >
                                    {line.weight % 1 === 0
                                      ? `${line.weight.toFixed(0)}kg`
                                      : `${line.weight.toFixed(1)}kg`}
                                  </text>
                                </g>
                              ))}

                              {/* Area under the curve */}
                              <path d={areaPath} fill="url(#areaGradient)" />

                              {/* Main chart line */}
                              <path
                                d={pathData}
                                fill="none"
                                stroke="url(#lineGradient)"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                filter="url(#dropShadow)"
                              />

                              {/* Data points with enhanced styling */}
                              {points.map((point, index) => {
                                const isHovered = hoveredPoint === index;
                                const isActive =
                                  hoveredPoint === null || isHovered;

                                return (
                                  <g key={index}>
                                    {/* Hover area (invisible but larger for easier interaction) */}
                                    <circle
                                      cx={point.x}
                                      cy={point.y}
                                      r="15"
                                      fill="transparent"
                                      style={{ cursor: 'pointer' }}
                                      tabIndex={0}
                                      role="button"
                                      aria-label={`Datapiste ${index + 1}: ${point.weight}kg, ${format(point.date, 'dd.MM.yyyy', { locale: fi })}`}
                                      onMouseEnter={() =>
                                        setHoveredPoint(index)
                                      }
                                      onMouseLeave={() => setHoveredPoint(null)}
                                      onFocus={() => setHoveredPoint(index)}
                                      onBlur={() => setHoveredPoint(null)}
                                      onKeyDown={e => {
                                        if (
                                          e.key === 'Enter' ||
                                          e.key === ' '
                                        ) {
                                          e.preventDefault();
                                          setHoveredPoint(
                                            hoveredPoint === index
                                              ? null
                                              : index
                                          );
                                        }
                                      }}
                                    />

                                    {/* Outer glow circle */}
                                    <circle
                                      cx={point.x}
                                      cy={point.y}
                                      r={isHovered ? '12' : '8'}
                                      fill="url(#lineGradient)"
                                      opacity={isHovered ? '0.4' : '0.2'}
                                      style={{
                                        transition: 'all 0.3s ease',
                                      }}
                                    />

                                    {/* Main data point */}
                                    <circle
                                      cx={point.x}
                                      cy={point.y}
                                      r={isHovered ? '6' : '5'}
                                      fill={chartPointCenterFill}
                                      stroke="url(#lineGradient)"
                                      strokeWidth={isHovered ? '4' : '3'}
                                      filter="url(#dropShadow)"
                                      opacity={isActive ? 1 : 0.5}
                                      style={{
                                        cursor: 'pointer',
                                        transition: 'all 0.3s ease',
                                      }}
                                    />

                                    {/* Enhanced tooltip for hovered point */}
                                    {isHovered && (
                                      <g>
                                        {/* Tooltip background */}
                                        <rect
                                          x={point.x - 45}
                                          y={point.y - 55}
                                          width="90"
                                          height="40"
                                          rx="8"
                                          fill={chartTooltipFill}
                                          stroke="url(#lineGradient)"
                                          strokeWidth="2"
                                          filter="url(#dropShadow)"
                                        />

                                        {/* Tooltip arrow */}
                                        <path
                                          d={`M ${point.x - 6} ${point.y - 15} L ${point.x} ${point.y - 8} L ${point.x + 6} ${point.y - 15} Z`}
                                          fill={chartTooltipFill}
                                        />

                                        {/* Tooltip text - weight */}
                                        <text
                                          x={point.x}
                                          y={point.y - 35}
                                          textAnchor="middle"
                                          fontSize="12"
                                          fill="white"
                                          fontWeight="700"
                                        >
                                          {point.weight}kg
                                        </text>

                                        {/* Tooltip text - date */}
                                        <text
                                          x={point.x}
                                          y={point.y - 22}
                                          textAnchor="middle"
                                          fontSize="9"
                                          fill="#cbd5e0"
                                          fontWeight="500"
                                        >
                                          {format(point.date, 'dd.MM.yyyy', {
                                            locale: fi,
                                          })}
                                        </text>
                                      </g>
                                    )}

                                    {/* Weight labels with background (only show when not hovered) */}
                                    {!isHovered && (
                                      <g
                                        opacity={isActive ? 1 : 0.5}
                                        style={{
                                          transition: 'opacity 0.3s ease',
                                        }}
                                      >
                                        <rect
                                          x={point.x - 18}
                                          y={point.y - 25}
                                          width="36"
                                          height="16"
                                          rx="8"
                                          fill={chartLabelRectFill}
                                          stroke={chartLabelRectStroke}
                                          strokeWidth="1"
                                          filter="url(#dropShadow)"
                                        />
                                        <text
                                          x={point.x}
                                          y={point.y - 13}
                                          textAnchor="middle"
                                          fontSize="9"
                                          fill={chartStrongFill}
                                          fontWeight="600"
                                        >
                                          {point.weight}kg
                                        </text>
                                      </g>
                                    )}

                                    {/* Date labels - positioned below chart area */}
                                    <text
                                      x={point.x}
                                      y={chartBottom + 15}
                                      textAnchor="middle"
                                      fontSize="9"
                                      fill={chartAxisFill}
                                      fontWeight="500"
                                      opacity={isActive ? 1 : 0.5}
                                      style={{
                                        transition: 'opacity 0.3s ease',
                                      }}
                                    >
                                      {format(point.date, 'dd.MM', {
                                        locale: fi,
                                      })}
                                    </text>
                                  </g>
                                );
                              })}

                              {/* Chart title */}
                              <text
                                x={250}
                                y={15}
                                textAnchor="middle"
                                fontSize="14"
                                fill={chartStrongFill}
                                fontWeight="600"
                              >
                                Painokehitys
                              </text>
                            </>
                          );
                        })()}
                      </svg>
                    </Box>
                  ) : (
                    <Box
                      bg={chartCardBg}
                      borderRadius="xl"
                      border="1px solid"
                      borderColor={chartCardBorder}
                      p={8}
                      textAlign="center"
                      shadow="sm"
                    >
                      <Text color={chartEmptyTitleColor} fontSize="sm" mb={2}>
                        📈 Painokehityksen seuranta
                      </Text>
                      <Text color={chartEmptySubColor} fontSize="xs">
                        Tarvitaan vähintään 2 treeniä kaavion näyttämiseen
                      </Text>
                    </Box>
                  )}
                </Box>
              </VStack>
            ) : (
              <Text color="gray.500">
                Ei kehitystietoja saatavilla valitulle liikkeelle
              </Text>
            )}
          </Card.Body>
        </Card.Root>

        {/* Recent Activity */}
        <Card.Root>
          <Card.Header>
            <HStack gap={2}>
              <Calendar size={20} />
              <Heading size="md">Viimeisimmät treenit</Heading>
            </HStack>
          </Card.Header>
          <Card.Body>
            <VStack gap={3} align="stretch">
              {recentWorkouts.slice(0, 5).map(workout => (
                <Card.Root key={workout.id} variant="outline" size="sm">
                  <Card.Body py={3}>
                    <HStack justify="space-between">
                      <VStack align="start" gap={1}>
                        <Text fontSize="sm" fontWeight="semibold">
                          {format(workout.date.toDate(), 'EEEE dd.MM.yyyy', {
                            locale: fi,
                          })}
                        </Text>
                        <HStack gap={4} fontSize="xs" color="gray.600">
                          <Text>{workout.exercises.length} liikettä</Text>
                          {workout.duration && (
                            <Text>{workout.duration} min</Text>
                          )}
                        </HStack>
                      </VStack>
                      <VStack align="end" gap={1}>
                        <HStack gap={2}>
                          <Badge
                            colorPalette={
                              workout.completed ? 'green' : 'yellow'
                            }
                            size="sm"
                          >
                            {workout.completed ? 'Valmis' : 'Kesken'}
                          </Badge>
                          <IconButton
                            aria-label="Poista treeni"
                            size="xs"
                            variant="ghost"
                            colorPalette="red"
                            onClick={() => handleDeleteWorkout(workout)}
                          >
                            <Trash2 size={12} />
                          </IconButton>
                        </HStack>
                        <Text fontSize="xs" color="gray.500">
                          {workout.exercises.reduce(
                            (total, ex) =>
                              total +
                              ex.sets.filter(set => set.completed).length,
                            0
                          )}{' '}
                          sarjaa
                        </Text>
                      </VStack>
                    </HStack>
                  </Card.Body>
                </Card.Root>
              ))}
            </VStack>
          </Card.Body>
        </Card.Root>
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
          <Text mt={2} fontSize="sm" color="gray.600">
            Treeni: {workoutToDelete.exercises.length} liikettä,{' '}
            {format(workoutToDelete.date.toDate(), 'dd.MM.yyyy HH:mm', {
              locale: fi,
            })}
          </Text>
        )}
      </DestructiveConfirmDialog>
    </Container>
  );
}
