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
} from '@chakra-ui/react';
import { m } from 'framer-motion';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { WorkoutDayDialog } from '@/components/calendar/WorkoutDayDialog';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Weight,
} from 'lucide-react';
import { Workout } from '@/types';
import { startOfWeek, endOfWeek, format, isToday } from 'date-fns';
import { fi } from 'date-fns/locale';
import {
  useCalendarView,
  type ViewMode,
  type WorkoutStats,
} from '@/components/calendar/useCalendarView';
import { exercisesLabel, workoutsLabel } from '@/lib/finnishPlural';

interface DayCellProps {
  day: Date;
  dayWorkouts: Workout[];
  isCurrentMonth: boolean;
  cardBg: string;
  borderColor: string;
  mutedFg: string;
  workoutAccentFg: string;
  isMdUp: boolean;
  onDateClick: (date: Date) => void;
}

function DayCell({
  day,
  dayWorkouts,
  isCurrentMonth,
  cardBg,
  borderColor,
  mutedFg,
  workoutAccentFg,
  isMdUp,
  onDateClick,
}: DayCellProps) {
  const hasWorkouts = dayWorkouts.length > 0;
  const today = isToday(day);
  const dotCount = Math.min(dayWorkouts.length, 3);
  const dayLabel = format(day, 'cccc d.M.yyyy', { locale: fi });

  return (
    <m.div
      variants={{
        hidden: { opacity: isMdUp ? 0 : 1, y: isMdUp ? 6 : 0 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: isMdUp ? 0.16 : 0 },
        },
      }}
      style={{ minWidth: 0 }}
    >
      <Card.Root
        {...(hasWorkouts
          ? {
              as: 'button' as const,
              onClick: () => onDateClick(day),
              'aria-label': `${dayLabel}, ${workoutsLabel(dayWorkouts.length)}`,
            }
          : { 'aria-label': dayLabel, role: 'group' })}
        aria-current={today ? 'date' : undefined}
        w="full"
        textAlign="left"
        variant="outline"
        h={{ base: '68px', md: '108px' }}
        cursor={hasWorkouts ? 'pointer' : 'default'}
        _focusVisible={{
          outline: '3px solid',
          outlineColor: 'blue.focusRing',
          outlineOffset: '2px',
        }}
        bg={cardBg}
        borderColor={today ? 'blue.500' : borderColor}
        borderWidth={today ? '2px' : '1px'}
        opacity={isCurrentMonth ? 1 : 0.45}
        _hover={hasWorkouts ? { transform: 'scale(1.02)' } : {}}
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
              {workoutsLabel(dayWorkouts.length)}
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
              {Array.from({ length: dotCount }).map((_, i) => (
                <Box
                  key={i}
                  w={{ base: '7px', md: '8px' }}
                  h={{ base: '7px', md: '8px' }}
                  bg="green.500"
                  borderRadius="full"
                  flexShrink={0}
                />
              ))}
            </HStack>
          )}
        </Card.Body>
      </Card.Root>
    </m.div>
  );
}

interface CalendarGridProps {
  viewMode: ViewMode;
  currentDate: Date;
  currentYear: number;
  days: Date[];
  workoutsByMonth: Workout[][];
  workoutsByDay: Map<string, Workout[]>;
  todayInfo: { month: number; year: number } | null;
  isMdUp: boolean;
  cardBg: string;
  borderColor: string;
  mutedFg: string;
  workoutAccentFg: string;
  gridTransition: ReturnType<typeof useCalendarView>['gridTransition'];
  calendarGridKey: string;
  onMonthClick: (month: number) => void;
  onDateClick: (date: Date) => void;
}

function CalendarGrid({
  viewMode,
  currentDate,
  currentYear,
  days,
  workoutsByMonth,
  workoutsByDay,
  todayInfo,
  isMdUp,
  cardBg,
  borderColor,
  mutedFg,
  workoutAccentFg,
  gridTransition,
  calendarGridKey,
  onMonthClick,
  onDateClick,
}: CalendarGridProps) {
  return (
    <m.div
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
            const monthWorkouts = workoutsByMonth[index];
            const hasWorkouts = monthWorkouts.length > 0;
            const monthName = format(new Date(currentYear, index, 1), 'LLLL', {
              locale: fi,
            });
            const isCurrentMonth =
              todayInfo !== null &&
              index === todayInfo.month &&
              currentYear === todayInfo.year;
            const exerciseCount = monthWorkouts.reduce(
              (total, w) => total + w.exercises.length,
              0
            );

            return (
              <Card.Root
                key={index}
                as="button"
                w="full"
                aria-label={`${monthName} ${currentYear}, ${
                  hasWorkouts
                    ? workoutsLabel(monthWorkouts.length)
                    : 'ei treenejä'
                }`}
                aria-current={isCurrentMonth ? 'date' : undefined}
                variant="outline"
                h={{ base: '100px', md: '120px' }}
                cursor="pointer"
                onClick={() => onMonthClick(index)}
                _focusVisible={{
                  outline: '3px solid',
                  outlineColor: 'blue.focusRing',
                  outlineOffset: '2px',
                }}
                bg={cardBg}
                borderColor={isCurrentMonth ? 'blue.400' : borderColor}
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
                      fontWeight={isCurrentMonth ? 'bold' : 'semibold'}
                      textAlign="center"
                      lineHeight="1.2"
                    >
                      {monthName}
                    </Text>

                    {hasWorkouts ? (
                      <VStack gap={1}>
                        <Badge
                          colorPalette="green"
                          variant="subtle"
                          size={{ base: 'sm', md: 'md' }}
                        >
                          {workoutsLabel(monthWorkouts.length)}
                        </Badge>
                        <Text
                          fontSize={{ base: 'xs', md: 'sm' }}
                          color={mutedFg}
                          textAlign="center"
                        >
                          {exercisesLabel(exerciseCount)}
                        </Text>
                      </VStack>
                    ) : (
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

          <m.div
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
                const dayKey = format(day, 'yyyy-MM-dd');
                const dayWorkouts = workoutsByDay.get(dayKey) ?? [];
                const isCurrentMonth =
                  viewMode === 'week' ||
                  day.getMonth() === currentDate.getMonth();

                return (
                  <DayCell
                    key={day.toISOString()}
                    day={day}
                    dayWorkouts={dayWorkouts}
                    isCurrentMonth={isCurrentMonth}
                    cardBg={cardBg}
                    borderColor={borderColor}
                    mutedFg={mutedFg}
                    workoutAccentFg={workoutAccentFg}
                    isMdUp={isMdUp}
                    onDateClick={onDateClick}
                  />
                );
              })}
            </SimpleGrid>
          </m.div>
        </>
      )}
    </m.div>
  );
}

function CalendarQuickStats({
  stats,
  viewMode,
  cardBg,
  borderColor,
  mutedFg,
}: {
  stats: WorkoutStats;
  viewMode: ViewMode;
  cardBg: string;
  borderColor: string;
  mutedFg: string;
}) {
  const periodLabel =
    viewMode === 'year'
      ? 'vuodessa'
      : viewMode === 'month'
        ? 'kuukaudessa'
        : 'viikossa';

  return (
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
              {stats.count}
            </Text>
            <Text
              fontSize={{ base: 'xs', md: 'sm' }}
              color={mutedFg}
              lineClamp={2}
            >
              Treeniä {periodLabel}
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
              {stats.exercises}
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
              {stats.avgDuration}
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
              {stats.completedSets}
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
  );
}

export default function CalendarView() {
  const {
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
  } = useCalendarView();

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
                      ? format(currentDate, 'LLLL yyyy', { locale: fi })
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

              <CalendarGrid
                viewMode={viewMode}
                currentDate={currentDate}
                currentYear={currentYear}
                days={days}
                workoutsByMonth={workoutsByMonth}
                workoutsByDay={workoutsByDay}
                todayInfo={todayInfo}
                isMdUp={isMdUp ?? false}
                cardBg={cardBg}
                borderColor={borderColor}
                mutedFg={mutedFg}
                workoutAccentFg={workoutAccentFg}
                gridTransition={gridTransition}
                calendarGridKey={calendarGridKey}
                onMonthClick={handleMonthClick}
                onDateClick={handleDateClick}
              />
            </VStack>
          </Card.Body>
        </Card.Root>

        <CalendarQuickStats
          stats={workoutStats}
          viewMode={viewMode}
          cardBg={cardBg}
          borderColor={borderColor}
          mutedFg={mutedFg}
        />
      </VStack>

      <WorkoutDayDialog
        open={open}
        onClose={onClose}
        selectedDate={selectedDate}
        selectedWorkouts={selectedWorkouts}
        onDeleteWorkout={handleDeleteWorkout}
      />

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
