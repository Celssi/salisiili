'use client';

import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Card,
  Badge,
  IconButton,
  chakra,
  useDisclosure,
} from '@chakra-ui/react';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { useColorModeValue } from '@/components/ui/color-mode';
import { toaster } from '@/components/ui/toaster-store';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef } from 'react';
import { History, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUserWorkouts, deleteWorkout } from '@/lib/firestore';
import { Workout, DEFAULT_EXERCISES } from '@/types';
import { format } from 'date-fns';
import { fi } from 'date-fns/locale';
import { exercisesLabel, setsLabel } from '@/lib/finnishPlural';
import { getExerciseMeasurementType } from '@/lib/exerciseMeasurement';
import { formatSession } from '@/lib/training';

const MAX_WORKOUTS = 100;

function getExerciseName(exerciseId: string): string {
  const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
  return exercise?.name || exerciseId;
}

function getExerciseNameForWorkout(
  exercise: Workout['exercises'][number]
): string {
  return exercise.exercise?.name ?? getExerciseName(exercise.exerciseId);
}

export default function HistoriaView() {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(
    null
  );
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const {
    open: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const secondaryTextFg = useColorModeValue('gray.600', 'gray.200');
  const tertiaryTextFg = useColorModeValue('gray.600', 'gray.300');
  const emptyHintFg = useColorModeValue('gray.600', 'gray.300');
  const emptyStateIconColor = useColorModeValue('#d1d5db', '#9ca3af');
  const expandedSectionBorder = useColorModeValue('gray.100', 'gray.600');

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  useEffect(() => {
    if (!user?.email) return;

    const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
      setWorkouts(allWorkouts.slice(0, MAX_WORKOUTS));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.email]);

  const handleDeleteWorkout = (workout: Workout) => {
    setWorkoutToDelete(workout);
    onDeleteOpen();
  };

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete || !user?.email) return;

    try {
      await deleteWorkout(workoutToDelete.id);
      notificationService.workoutDeleted();
      setWorkoutToDelete(null);
      onDeleteClose();
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

  const toggleExpand = (workoutId: string) => {
    setExpandedWorkoutId(prev => (prev === workoutId ? null : workoutId));
  };

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={6} align="stretch">
        <PageHeading icon={History}>Historia</PageHeading>

        <Text color={secondaryTextFg} fontSize="sm">
          Kaikki treenisi aikajärjestyksessä. Uusimmat ensin.
        </Text>

        {loading ? (
          <Text color={tertiaryTextFg}>Ladataan...</Text>
        ) : workouts.length === 0 ? (
          <Card.Root>
            <Card.Body py={12} textAlign="center">
              <History
                size={48}
                color={emptyStateIconColor}
                style={{ margin: '0 auto 16px' }}
              />
              <Text color={tertiaryTextFg}>Ei vielä treenejä</Text>
              <Text fontSize="sm" color={emptyHintFg} mt={2}>
                Aloita treenaus Treeni-välilehdeltä
              </Text>
            </Card.Body>
          </Card.Root>
        ) : (
          <VStack gap={3} align="stretch">
            {workouts.map(workout => (
              <Card.Root key={workout.id} variant="outline" size="sm">
                <Card.Body py={3}>
                  <VStack gap={2} align="stretch">
                    <HStack justify="space-between" wrap="wrap" gap={2}>
                      <chakra.button
                        type="button"
                        display="flex"
                        alignItems="center"
                        gap={2}
                        flex={1}
                        minW={0}
                        minH="44px"
                        textAlign="left"
                        cursor="pointer"
                        borderRadius="md"
                        onClick={() => toggleExpand(workout.id)}
                        aria-expanded={expandedWorkoutId === workout.id}
                        aria-controls={`treeni-${workout.id}-liikkeet`}
                        _focusVisible={{
                          outline: '3px solid',
                          outlineColor: 'blue.focusRing',
                          outlineOffset: '2px',
                        }}
                      >
                        <Text
                          as="span"
                          fontSize="sm"
                          fontWeight="semibold"
                          lineClamp={1}
                        >
                          {format(workout.date.toDate(), 'EEEE d.M.yyyy', {
                            locale: fi,
                          })}
                        </Text>
                        {workout.date?.toDate && (
                          <Text as="span" fontSize="xs" color={tertiaryTextFg}>
                            {format(workout.date.toDate(), 'HH:mm', {
                              locale: fi,
                            })}
                          </Text>
                        )}
                        <Box as="span" flexShrink={0} aria-hidden>
                          {expandedWorkoutId === workout.id ? (
                            <ChevronUp size={16} />
                          ) : (
                            <ChevronDown size={16} />
                          )}
                        </Box>
                      </chakra.button>
                      <HStack gap={2} flexShrink={0}>
                        <Badge
                          colorPalette={workout.completed ? 'green' : 'yellow'}
                          size="sm"
                        >
                          {workout.completed ? 'Valmis' : 'Kesken'}
                        </Badge>
                        <IconButton
                          aria-label={`Poista treeni ${format(
                            workout.date.toDate(),
                            'd.M.yyyy HH:mm'
                          )}`}
                          size="sm"
                          minW="44px"
                          minH="44px"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => handleDeleteWorkout(workout)}
                        >
                          <Trash2 size={16} aria-hidden />
                        </IconButton>
                      </HStack>
                    </HStack>

                    <HStack gap={4} fontSize="xs" color={secondaryTextFg}>
                      <Text>{exercisesLabel(workout.exercises.length)}</Text>
                      {workout.duration && <Text>{workout.duration} min</Text>}
                      <Text>
                        {setsLabel(
                          workout.exercises.reduce(
                            (total, ex) =>
                              total +
                              ex.sets.filter(set => set.completed).length,
                            0
                          )
                        )}
                      </Text>
                    </HStack>

                    {expandedWorkoutId === workout.id && (
                      <Box
                        id={`treeni-${workout.id}-liikkeet`}
                        pt={2}
                        mt={2}
                        borderTopWidth="1px"
                        borderColor={expandedSectionBorder}
                      >
                        <VStack gap={1} align="stretch">
                          {workout.exercises.map(ex => {
                            const completedSets = ex.sets
                              .filter(set => set.completed)
                              .map(set => ({
                                reps: set.reps || 0,
                                weight: set.weight,
                              }));
                            const sessionText = completedSets.length
                              ? formatSession(
                                  { sets: completedSets },
                                  getExerciseMeasurementType(ex.exercise)
                                )
                              : null;
                            return (
                              <Box
                                key={ex.exerciseId}
                                fontSize="xs"
                                color={secondaryTextFg}
                              >
                                <Text>• {getExerciseNameForWorkout(ex)}</Text>
                                {sessionText && (
                                  <Text pl={4} color={tertiaryTextFg}>
                                    {sessionText}
                                  </Text>
                                )}
                              </Box>
                            );
                          })}
                        </VStack>
                      </Box>
                    )}
                  </VStack>
                </Card.Body>
              </Card.Root>
            ))}
          </VStack>
        )}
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
          <Text mt={2} fontSize="sm" color={secondaryTextFg}>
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
