'use client';

import {
  VStack,
  HStack,
  Text,
  Card,
  Badge,
  IconButton,
} from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@chakra-ui/react';
import { Clock, Weight, Trash2 } from 'lucide-react';
import { useColorModeValue } from '@/components/ui/color-mode';
import { Workout, translateMuscleGroup } from '@/types';
import type { ExerciseMeasurementType } from '@/types';
import {
  formatLoadValue,
  getExerciseMeasurementType,
} from '@/lib/exerciseMeasurement';
import { translateExerciseMeasurement } from '@/lib/i18n/exerciseMeasurement';
import { format } from 'date-fns';
import { fi } from 'date-fns/locale';
import { exercisesLabel } from '@/lib/finnishPlural';
import { formatSession } from '@/lib/training';

function summarizeExerciseSets(exercise: Workout['exercises'][number]) {
  let completedSets = 0;
  let maxWeight = 0;
  let totalReps = 0;
  for (const set of exercise.sets) {
    if (set.completed) {
      completedSets++;
      maxWeight = Math.max(maxWeight, set.weight);
      totalReps += set.reps;
    }
  }
  return {
    completedSets,
    totalSets: exercise.sets.length,
    maxWeight,
    totalReps,
  };
}

/** "80 kg × 8, 90 kg × 6, 100 kg × 4"-style per-set line, null without sets. */
function formatCompletedSets(
  exercise: Workout['exercises'][number],
  measurementType: ExerciseMeasurementType
) {
  const sets = exercise.sets
    .filter(set => set.completed)
    .map(set => ({ reps: set.reps || 0, weight: set.weight }));
  return sets.length > 0 ? formatSession({ sets }, measurementType) : null;
}

export interface WorkoutDayDialogProps {
  open: boolean;
  onClose: () => void;
  selectedDate: Date | null;
  selectedWorkouts: Workout[];
  onDeleteWorkout: (workout: Workout) => void;
}

export function WorkoutDayDialog({
  open,
  onClose,
  selectedDate,
  selectedWorkouts,
  onDeleteWorkout,
}: WorkoutDayDialogProps) {
  const mutedFg = useColorModeValue('gray.600', 'gray.300');

  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
      size="xl"
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Treenit -{' '}
            {selectedDate && format(selectedDate, 'dd.MM.yyyy', { locale: fi })}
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
                          colorPalette={workout.completed ? 'green' : 'yellow'}
                        >
                          {workout.completed ? 'Valmis' : 'Kesken'}
                        </Badge>
                        <IconButton
                          aria-label={`Poista treeni ${index + 1}`}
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
                    </HStack>

                    <HStack gap={4} fontSize="sm" color={mutedFg}>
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
                        <Text>{exercisesLabel(workout.exercises.length)}</Text>
                      </HStack>
                    </HStack>

                    <Separator />

                    <VStack gap={3} align="stretch">
                      {workout.exercises.map(exercise => {
                        const {
                          completedSets,
                          totalSets,
                          maxWeight,
                          totalReps,
                        } = summarizeExerciseSets(exercise);
                        const measurementType = getExerciseMeasurementType(
                          exercise.exercise
                        );
                        const sessionText = formatCompletedSets(
                          exercise,
                          measurementType
                        );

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
                                    color={mutedFg}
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
                                      {measurementType === 'duration' ? (
                                        <Badge size="sm" colorPalette="blue">
                                          {formatLoadValue(
                                            maxWeight,
                                            'duration'
                                          )}
                                        </Badge>
                                      ) : (
                                        <>
                                          <Badge size="sm" colorPalette="green">
                                            {totalReps}{' '}
                                            {translateExerciseMeasurement(
                                              'repsUnit'
                                            )}
                                          </Badge>
                                          <Badge size="sm" colorPalette="blue">
                                            {formatLoadValue(
                                              maxWeight,
                                              'weight'
                                            )}
                                          </Badge>
                                        </>
                                      )}
                                    </HStack>
                                  )}
                                </HStack>

                                {sessionText && (
                                  <Text fontSize="xs" color={mutedFg}>
                                    {sessionText}
                                  </Text>
                                )}

                                {exercise.notes && (
                                  <Text
                                    fontSize="xs"
                                    color={mutedFg}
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
  );
}
