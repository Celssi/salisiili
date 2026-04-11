'use client';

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
  useBreakpointValue,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useMotionSafeTransition, motionTransition } from '@/lib/motion';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  PageHeading,
  PAGE_CONTAINER_PROPS,
} from '@/components/ui/page-heading';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { Separator } from '@chakra-ui/react';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Weight,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUserWorkoutsByDateRange, deleteWorkout } from '@/lib/firestore';
import { Workout, translateMuscleGroup } from '@/types';
import { Timestamp } from 'firebase/firestore';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  isToday,
} from 'date-fns';
import { fi } from 'date-fns/locale';

export default function CalendarView() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedWorkouts, setSelectedWorkouts] = useState<Workout[]>([]);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'year'>('month');
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const { open, onOpen, onClose } = useDisclosure();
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

  const loadWorkouts = async () => {
    if (!user?.email) return;

    let startDate: Date;
    let endDate: Date;

    if (viewMode === 'year') {
      startDate = new Date(currentYear, 0, 1); // January 1st of the year
      endDate = new Date(currentYear, 11, 31); // December 31st of the year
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
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadWorkouts();
    }, 0);
    return () => clearTimeout(t);
  }, [user, currentDate, viewMode, currentYear]);

  useEffect(() => {
    // Update currentDate when year changes
    const newDate = new Date(currentDate);
    newDate.setFullYear(currentYear);
    setCurrentDate(newDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to calendar year control, not full currentDate
  }, [currentYear]);

  const getDaysToShow = () => {
    if (viewMode === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    } else {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: weekStart, end: weekEnd });
    }
  };

  const getWorkoutsForDate = (date: Date): Workout[] => {
    return workouts.filter(workout => isSameDay(workout.date.toDate(), date));
  };

  const getWorkoutsForMonth = (month: number, year: number): Workout[] => {
    return workouts.filter(workout => {
      const workoutDate = workout.date.toDate();
      return (
        workoutDate.getMonth() === month && workoutDate.getFullYear() === year
      );
    });
  };

  const handleMonthClick = (month: number) => {
    const newDate = new Date(currentYear, month, 1);
    setCurrentDate(newDate);
    setViewMode('month');
  };

  const handleDateClick = (date: Date) => {
    const dayWorkouts = getWorkoutsForDate(date);
    if (dayWorkouts.length > 0) {
      setSelectedDate(date);
      setSelectedWorkouts(dayWorkouts);
      onOpen();
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    if (viewMode === 'year') {
      // In year view, this navigates years
      navigateYear(direction);
    } else if (viewMode === 'month') {
      const newDate =
        direction === 'next'
          ? addMonths(currentDate, 1)
          : subMonths(currentDate, 1);
      setCurrentDate(newDate);
      setCurrentYear(newDate.getFullYear());
    } else {
      const newDate =
        direction === 'next'
          ? addWeeks(currentDate, 1)
          : subWeeks(currentDate, 1);
      setCurrentDate(newDate);
      setCurrentYear(newDate.getFullYear());
    }
  };

  const navigateYear = (direction: 'prev' | 'next') => {
    const newYear = direction === 'next' ? currentYear + 1 : currentYear - 1;
    setCurrentYear(newYear);
  };

  // const formatWorkoutSummary = (workout: Workout): string => {
  //   const exerciseCount = workout.exercises.length;
  //   const completedSets = workout.exercises.reduce(
  //     (total, ex) => total + ex.sets.filter(set => set.completed).length,
  //     0
  //   );
  //   return `${exerciseCount} liikettä, ${completedSets} sarjaa`;
  // };

  const handleDeleteWorkout = (workout: Workout) => {
    setWorkoutToDelete(workout);
    onDeleteOpen();
  };

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete) return;

    try {
      await deleteWorkout(workoutToDelete.id);

      // Update the workouts list by removing the deleted workout
      setWorkouts(prev => prev.filter(w => w.id !== workoutToDelete.id));
      setSelectedWorkouts(prev =>
        prev.filter(w => w.id !== workoutToDelete.id)
      );

      notificationService.workoutDeleted();

      setWorkoutToDelete(null);
      onDeleteClose();

      // Close the main modal if no workouts left for this date
      if (selectedWorkouts.length === 1) {
        onClose();
      }
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

  const days = getDaysToShow();

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={6} align="stretch">
        <VStack gap={4} align="stretch">
          <PageHeading icon={Calendar}>Treenikalenteri</PageHeading>
          <HStack justify="center" w="full" overflowX="auto" py={1}>
            <SegmentedControl
              size="sm"
              colorPalette="blue"
              items={[
                { value: 'month', label: 'Kuukausi' },
                { value: 'week', label: 'Viikko' },
                { value: 'year', label: 'Vuosi' },
              ]}
              value={viewMode}
              onValueChange={e => {
                const v = e.value;
                if (v === 'month' || v === 'week' || v === 'year') {
                  setViewMode(v);
                }
              }}
            />
          </HStack>

          {/* Vuosivalitsin vain vuosinäkymässä; viikko/kuukausi käyttää kortin nuolia */}
          {viewMode === 'year' && (
            <HStack justify="center" gap={4}>
              <Text fontSize="sm" color={mutedFg}>
                Vuosi:
              </Text>
              <HStack gap={2}>
                <IconButton
                  onClick={() => navigateYear('prev')}
                  aria-label="Edellinen vuosi"
                  variant="ghost"
                  size="sm"
                >
                  <ChevronLeft size={14} />
                </IconButton>
                <Text fontWeight="semibold" minW="50px" textAlign="center">
                  {currentYear}
                </Text>
                <IconButton
                  onClick={() => navigateYear('next')}
                  aria-label="Seuraava vuosi"
                  variant="ghost"
                  size="sm"
                >
                  <ChevronRight size={14} />
                </IconButton>
              </HStack>
            </HStack>
          )}
        </VStack>

        <Card.Root
          bg={cardBg}
          boxShadow="sm"
          rounded="xl"
          borderWidth="1px"
          borderColor={borderColor}
        >
          <Card.Body>
            <VStack gap={4}>
              {/* Navigation */}
              <HStack justify="space-between" w="full" align="center">
                <IconButton
                  onClick={() => navigateMonth('prev')}
                  aria-label={
                    viewMode === 'year'
                      ? 'Edellinen vuosi'
                      : viewMode === 'month'
                        ? 'Edellinen kuukausi'
                        : 'Edellinen viikko'
                  }
                  variant="ghost"
                  size={{ base: 'sm', md: 'md' }}
                >
                  <ChevronLeft size={16} />
                </IconButton>
                <Heading
                  size={{ base: 'sm', md: 'md' }}
                  textAlign="center"
                  flex="1"
                  px={2}
                >
                  {viewMode === 'year'
                    ? `${currentYear}`
                    : viewMode === 'month'
                      ? format(currentDate, 'MMMM yyyy', { locale: fi })
                      : `${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'dd.MM', { locale: fi })} - ${format(endOfWeek(currentDate, { weekStartsOn: 1 }), 'dd.MM.yyyy', { locale: fi })}`}
                </Heading>
                <IconButton
                  onClick={() => navigateMonth('next')}
                  aria-label={
                    viewMode === 'year'
                      ? 'Seuraava vuosi'
                      : viewMode === 'month'
                        ? 'Seuraava kuukausi'
                        : 'Seuraava viikko'
                  }
                  variant="ghost"
                  size={{ base: 'sm', md: 'md' }}
                >
                  <ChevronRight size={16} />
                </IconButton>
              </HStack>

              <motion.div
                key={calendarGridKey}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={gridTransition}
                style={{ width: '100%' }}
              >
                {viewMode === 'year' ? (
                  <SimpleGrid
                    columns={{ base: 2, md: 3, lg: 4 }}
                    gap={{ base: 3, md: 4 }}
                    w="full"
                  >
                    {Array.from({ length: 12 }, (_, index) => {
                      const monthWorkouts = getWorkoutsForMonth(
                        index,
                        currentYear
                      );
                      const hasWorkouts = monthWorkouts.length > 0;
                      const monthName = format(
                        new Date(currentYear, index, 1),
                        'MMMM',
                        { locale: fi }
                      );
                      const isCurrentMonth =
                        index === new Date().getMonth() &&
                        currentYear === new Date().getFullYear();

                      return (
                        <Card.Root
                          key={index}
                          variant="outline"
                          h={{ base: '100px', md: '120px' }}
                          cursor="pointer"
                          onClick={() => handleMonthClick(index)}
                          bg={cardBg}
                          borderColor={
                            isCurrentMonth ? 'blue.400' : borderColor
                          }
                          borderWidth={isCurrentMonth ? '2px' : '1px'}
                          position="relative"
                          overflow="hidden"
                          boxShadow="xs"
                          _hover={{ transform: 'scale(1.02)' }}
                          transition="transform 0.2s ease"
                        >
                          {hasWorkouts && (
                            <Box
                              position="absolute"
                              bottom={0}
                              left={0}
                              right={0}
                              h="3px"
                              bg="green.500"
                              borderRadius="sm"
                            />
                          )}
                          <Card.Body p={{ base: 3, md: 4 }}>
                            <VStack
                              gap={{ base: 2, md: 3 }}
                              align="center"
                              h="full"
                              justify="center"
                            >
                              <Text
                                fontSize={{ base: 'md', md: 'lg' }}
                                fontWeight={
                                  isCurrentMonth ? 'bold' : 'semibold'
                                }
                                textAlign="center"
                                lineHeight="1.2"
                              >
                                {monthName}
                              </Text>

                              {hasWorkouts && (
                                <VStack gap={1}>
                                  <Badge
                                    colorPalette="green"
                                    variant="subtle"
                                    size={{ base: 'sm', md: 'md' }}
                                  >
                                    {monthWorkouts.length} treeniä
                                  </Badge>
                                  <Text
                                    fontSize={{ base: 'xs', md: 'sm' }}
                                    color={mutedFg}
                                    textAlign="center"
                                  >
                                    {monthWorkouts.reduce(
                                      (total, w) => total + w.exercises.length,
                                      0
                                    )}{' '}
                                    liikettä
                                  </Text>
                                </VStack>
                              )}

                              {!hasWorkouts && (
                                <Text
                                  fontSize={{ base: 'xs', md: 'sm' }}
                                  color={mutedFg}
                                  textAlign="center"
                                >
                                  Ei treenejä
                                </Text>
                              )}
                            </VStack>
                          </Card.Body>
                        </Card.Root>
                      );
                    })}
                  </SimpleGrid>
                ) : (
                  <>
                    <SimpleGrid columns={7} gap={{ base: 1, md: 2 }} w="full">
                      {['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su'].map(day => (
                        <Text
                          key={day}
                          textAlign="center"
                          fontWeight="bold"
                          fontSize={{ base: 'sm', md: 'md' }}
                          color={mutedFg}
                        >
                          {day}
                        </Text>
                      ))}
                    </SimpleGrid>

                    <motion.div
                      variants={{
                        hidden: {},
                        show: {
                          transition: {
                            staggerChildren: isMdUp ? 0.02 : 0,
                            delayChildren: isMdUp ? 0.03 : 0,
                          },
                        },
                      }}
                      initial="hidden"
                      animate="show"
                      style={{ width: '100%' }}
                    >
                      <SimpleGrid columns={7} gap={{ base: 1, md: 2 }} w="full">
                        {days.map(day => {
                          const dayWorkouts = getWorkoutsForDate(day);
                          const hasWorkouts = dayWorkouts.length > 0;
                          const today = isToday(day);
                          const isCurrentMonth =
                            viewMode === 'week' ||
                            day.getMonth() === currentDate.getMonth();
                          const dotCount = Math.min(dayWorkouts.length, 3);

                          return (
                            <motion.div
                              key={day.toISOString()}
                              variants={{
                                hidden: {
                                  opacity: isMdUp ? 0 : 1,
                                  y: isMdUp ? 6 : 0,
                                },
                                show: {
                                  opacity: 1,
                                  y: 0,
                                  transition: { duration: isMdUp ? 0.16 : 0 },
                                },
                              }}
                              style={{ minWidth: 0 }}
                            >
                              <Card.Root
                                variant="outline"
                                h={{ base: '68px', md: '108px' }}
                                cursor={hasWorkouts ? 'pointer' : 'default'}
                                onClick={() => handleDateClick(day)}
                                bg={cardBg}
                                borderColor={today ? 'blue.500' : borderColor}
                                borderWidth={today ? '2px' : '1px'}
                                opacity={isCurrentMonth ? 1 : 0.45}
                                _hover={
                                  hasWorkouts
                                    ? { transform: 'scale(1.02)' }
                                    : {}
                                }
                                transition="transform 0.2s ease"
                                position="relative"
                                overflow="hidden"
                                boxShadow="xs"
                              >
                                <Card.Body
                                  p={{ base: 1.5, md: 2 }}
                                  display="flex"
                                  flexDirection="column"
                                  h="full"
                                >
                                  <Text
                                    fontSize={{ base: 'sm', md: 'md' }}
                                    fontWeight={today ? 'bold' : 'semibold'}
                                    color={isCurrentMonth ? 'inherit' : mutedFg}
                                    lineHeight="1.1"
                                  >
                                    {format(day, 'd')}
                                  </Text>
                                  {hasWorkouts && (
                                    <Text
                                      display={{ base: 'none', md: 'block' }}
                                      fontSize="xs"
                                      color={workoutAccentFg}
                                      fontWeight="medium"
                                      mt={1}
                                      lineClamp={1}
                                    >
                                      {dayWorkouts.length}{' '}
                                      {dayWorkouts.length === 1
                                        ? 'treeni'
                                        : 'treeniä'}
                                    </Text>
                                  )}
                                  {hasWorkouts && (
                                    <HStack
                                      gap={1}
                                      justify="center"
                                      position="absolute"
                                      bottom="6px"
                                      left={0}
                                      right={0}
                                      px={1}
                                    >
                                      {Array.from({ length: dotCount }).map(
                                        (_, i) => (
                                          <Box
                                            key={i}
                                            w={{ base: '7px', md: '8px' }}
                                            h={{ base: '7px', md: '8px' }}
                                            bg="green.500"
                                            borderRadius="full"
                                            flexShrink={0}
                                          />
                                        )
                                      )}
                                    </HStack>
                                  )}
                                </Card.Body>
                              </Card.Root>
                            </motion.div>
                          );
                        })}
                      </SimpleGrid>
                    </motion.div>
                  </>
                )}
              </motion.div>
            </VStack>
          </Card.Body>
        </Card.Root>

        {/* Quick Stats */}
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={{ base: 3, md: 4 }}>
          <Card.Root
            bg={cardBg}
            boxShadow="sm"
            rounded="xl"
            borderWidth="1px"
            borderColor={borderColor}
          >
            <Card.Body py={{ base: 4, md: 6 }} px={3}>
              <VStack gap={2} align="center" w="full" textAlign="center">
                <Box color="blue.500">
                  <Calendar size={22} />
                </Box>
                <Text
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                  lineHeight="shorter"
                >
                  {workouts.length}
                </Text>
                <Text
                  fontSize={{ base: 'xs', md: 'sm' }}
                  color={mutedFg}
                  lineClamp={2}
                >
                  Treeniä{' '}
                  {viewMode === 'year'
                    ? 'vuodessa'
                    : viewMode === 'month'
                      ? 'kuukaudessa'
                      : 'viikossa'}
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>

          <Card.Root
            bg={cardBg}
            boxShadow="sm"
            rounded="xl"
            borderWidth="1px"
            borderColor={borderColor}
          >
            <Card.Body py={{ base: 4, md: 6 }} px={3}>
              <VStack gap={2} align="center" w="full" textAlign="center">
                <Box color="blue.500">
                  <Weight size={22} />
                </Box>
                <Text
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                  lineHeight="shorter"
                >
                  {workouts.reduce((total, w) => total + w.exercises.length, 0)}
                </Text>
                <Text
                  fontSize={{ base: 'xs', md: 'sm' }}
                  color={mutedFg}
                  lineClamp={2}
                >
                  Liikettä yhteensä
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>

          <Card.Root
            bg={cardBg}
            boxShadow="sm"
            rounded="xl"
            borderWidth="1px"
            borderColor={borderColor}
          >
            <Card.Body py={{ base: 4, md: 6 }} px={3}>
              <VStack gap={2} align="center" w="full" textAlign="center">
                <Box color="blue.500">
                  <Clock size={22} />
                </Box>
                <Text
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                  lineHeight="shorter"
                >
                  {Math.round(
                    workouts.reduce(
                      (total, w) => total + (w.duration || 0),
                      0
                    ) / Math.max(workouts.length, 1)
                  )}
                </Text>
                <Text
                  fontSize={{ base: 'xs', md: 'sm' }}
                  color={mutedFg}
                  lineClamp={2}
                >
                  Min / treeni
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>

          <Card.Root
            bg={cardBg}
            boxShadow="sm"
            rounded="xl"
            borderWidth="1px"
            borderColor={borderColor}
          >
            <Card.Body py={{ base: 4, md: 6 }} px={3}>
              <VStack gap={2} align="center" w="full" textAlign="center">
                <Text fontSize="2xl" lineHeight="1">
                  💪
                </Text>
                <Text
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                  lineHeight="shorter"
                >
                  {workouts.reduce(
                    (total, w) =>
                      total +
                      w.exercises.reduce(
                        (exTotal, ex) =>
                          exTotal + ex.sets.filter(set => set.completed).length,
                        0
                      ),
                    0
                  )}
                </Text>
                <Text
                  fontSize={{ base: 'xs', md: 'sm' }}
                  color={mutedFg}
                  lineClamp={2}
                >
                  Sarjaa yhteensä
                </Text>
              </VStack>
            </Card.Body>
          </Card.Root>
        </SimpleGrid>
      </VStack>

      {/* Workout Details Modal */}
      <DialogRoot
        open={open}
        onOpenChange={({ open }) => !open && onClose()}
        size="xl"
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Treenit -{' '}
              {selectedDate &&
                format(selectedDate, 'dd.MM.yyyy', { locale: fi })}
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody pb={6}>
            <VStack gap={4} align="stretch">
              {selectedWorkouts.map((workout, index) => (
                <Card.Root key={workout.id} variant="outline">
                  <Card.Body>
                    <VStack gap={3} align="stretch">
                      <HStack justify="space-between">
                        <Text fontWeight="semibold">Treeni {index + 1}</Text>
                        <HStack gap={2}>
                          <Badge
                            colorPalette={
                              workout.completed ? 'green' : 'yellow'
                            }
                          >
                            {workout.completed ? 'Valmis' : 'Kesken'}
                          </Badge>
                          <IconButton
                            aria-label="Poista treeni"
                            size="sm"
                            variant="ghost"
                            colorPalette="red"
                            onClick={() => handleDeleteWorkout(workout)}
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </HStack>
                      </HStack>

                      <HStack gap={4} fontSize="sm" color="gray.600">
                        <HStack>
                          <Clock size={14} />
                          <Text>
                            {workout.duration
                              ? `${workout.duration} min`
                              : 'Ei kestoa'}
                          </Text>
                        </HStack>
                        <HStack>
                          <Weight size={14} />
                          <Text>{workout.exercises.length} liikettä</Text>
                        </HStack>
                      </HStack>

                      <Separator />

                      <VStack gap={3} align="stretch">
                        {workout.exercises.map(exercise => {
                          const completedSets = exercise.sets.filter(
                            set => set.completed
                          ).length;
                          const totalSets = exercise.sets.length;
                          const maxWeight =
                            completedSets > 0
                              ? Math.max(
                                  ...exercise.sets
                                    .filter(s => s.completed)
                                    .map(s => s.weight)
                                )
                              : 0;
                          const totalReps = exercise.sets
                            .filter(s => s.completed)
                            .reduce((sum, s) => sum + s.reps, 0);

                          return (
                            <Card.Root
                              key={exercise.exerciseId}
                              variant="outline"
                              size="sm"
                              overflow="hidden"
                            >
                              <Card.Body p={3}>
                                <VStack gap={2} align="stretch">
                                  <HStack justify="space-between" align="start">
                                    <Text
                                      fontSize="sm"
                                      fontWeight="semibold"
                                      wordBreak="break-word"
                                      flex="1"
                                      minW="0"
                                    >
                                      {exercise.exercise.name}
                                    </Text>
                                    <Text
                                      fontSize="xs"
                                      color="gray.500"
                                      flexShrink={0}
                                    >
                                      {completedSets}/{totalSets} sarjaa
                                    </Text>
                                  </HStack>
                                  <HStack
                                    justify="space-between"
                                    align="center"
                                    flexWrap="wrap"
                                    gap={2}
                                  >
                                    <HStack gap={1} flexWrap="wrap">
                                      {exercise.exercise.muscle_groups.map(
                                        muscle => (
                                          <Badge
                                            key={muscle}
                                            size="sm"
                                            colorPalette="blue"
                                            variant="subtle"
                                          >
                                            {translateMuscleGroup(muscle)}
                                          </Badge>
                                        )
                                      )}
                                    </HStack>
                                    {completedSets > 0 && (
                                      <HStack gap={2} flexShrink={0}>
                                        <Badge size="sm" colorPalette="green">
                                          {totalReps} toistoa
                                        </Badge>
                                        <Badge size="sm" colorPalette="blue">
                                          {maxWeight}kg
                                        </Badge>
                                      </HStack>
                                    )}
                                  </HStack>

                                  {exercise.notes && (
                                    <Text
                                      fontSize="xs"
                                      color="gray.600"
                                      fontStyle="italic"
                                    >
                                      💭 {exercise.notes}
                                    </Text>
                                  )}
                                </VStack>
                              </Card.Body>
                            </Card.Root>
                          );
                        })}
                      </VStack>
                    </VStack>
                  </Card.Body>
                </Card.Root>
              ))}
            </VStack>
          </DialogBody>
        </DialogContent>
      </DialogRoot>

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
