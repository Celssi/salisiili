'use client';

import {
  VStack,
  HStack,
  Text,
  Card,
  Badge,
  Button,
  IconButton,
  Flex,
  Box,
} from '@chakra-ui/react';
import { m } from 'framer-motion';
import { Check, X, Edit } from 'lucide-react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { ExerciseSet, WorkoutExercise } from '@/types';
import { getSetEditKey } from '@/components/workout/setEditUtils';
import {
  formatCompletedSet,
  formatLoadValue,
  getExerciseMeasurementType,
  showsDurationField,
  showsRepsField,
  showsWeightField,
} from '@/lib/exerciseMeasurement';
import { translateExerciseMeasurement } from '@/lib/i18n/exerciseMeasurement';
import { meetsTarget, type ExerciseProgression } from '@/lib/training';

interface ExerciseSetListProps {
  /** Last session and the next small step, when the exercise has history. */
  progression?: ExerciseProgression;
  workoutExercise: WorkoutExercise;
  exerciseIndex: number;
  homeBorder: string;
  setMetaFg: string;
  secondaryTextFg: string;
  editModePerSet: Record<string, boolean>;
  weightDraftBySet: Record<string, string>;
  checkEditMode: (exerciseIndex: number, setIndex: number) => boolean;
  onUpdateSet: (
    exerciseIndex: number,
    setIndex: number,
    updates: Partial<ExerciseSet>
  ) => void;
  onCompleteSet: (exerciseIndex: number, setIndex: number) => void;
  onUncompleteSet: (exerciseIndex: number, setIndex: number) => void;
  onToggleSetEditMode: (exerciseIndex: number, setIndex: number) => void;
  onWeightDraftChange: (key: string, value: string) => void;
}

function ProgressionHint({
  progression,
  hits,
  sets,
  secondaryTextFg,
}: {
  progression: ExerciseProgression;
  hits: number;
  sets: number;
  secondaryTextFg: string;
}) {
  return (
    <Box w="full" px={1} fontSize="sm">
      <Text color={secondaryTextFg}>Viime kerralla {progression.lastText}</Text>
      <HStack justify="space-between" gap={2} flexWrap="wrap">
        <Text fontWeight="medium">🎯 Kokeile: {progression.targetText}</Text>
        {hits > 0 ? (
          <Text
            color="green.600"
            _dark={{ color: 'green.300' }}
            fontWeight="medium"
          >
            {hits}/{sets} tavoitteessa
          </Text>
        ) : null}
      </HStack>
    </Box>
  );
}

export function ExerciseSetList({
  progression,
  workoutExercise,
  exerciseIndex,
  homeBorder,
  setMetaFg,
  secondaryTextFg,
  weightDraftBySet,
  checkEditMode,
  onUpdateSet,
  onCompleteSet,
  onUncompleteSet,
  onToggleSetEditMode,
  onWeightDraftChange,
}: ExerciseSetListProps) {
  const measurementType = getExerciseMeasurementType(workoutExercise.exercise);
  const showReps = showsRepsField(measurementType);
  const showWeight = showsWeightField(measurementType);
  const showDuration = showsDurationField(measurementType);

  const hitTarget = (set: ExerciseSet) =>
    Boolean(
      progression &&
      set.completed &&
      meetsTarget(set, progression.target, measurementType)
    );
  const hits = workoutExercise.sets.filter(hitTarget).length;

  return (
    <VStack gap={{ base: 2, md: 2 }}>
      {progression ? (
        <ProgressionHint
          progression={progression}
          hits={hits}
          sets={workoutExercise.sets.length}
          secondaryTextFg={secondaryTextFg}
        />
      ) : null}
      {workoutExercise.sets.map((set, setIndex) => (
        <m.div
          key={set.id}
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
            <Card.Body py={set.completed ? 1.5 : 2.5} px={{ base: 2.5, md: 3 }}>
              {set.completed ? (
                <HStack justify="space-between" align="center" w="full">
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
                    {hitTarget(set) ? (
                      <Badge
                        colorPalette="orange"
                        size="sm"
                        title="Tavoite saavutettu"
                      >
                        🎯 Tavoite
                      </Badge>
                    ) : null}
                    <Text fontSize="sm" fontWeight="medium" color={setMetaFg}>
                      {formatCompletedSet(
                        set.reps,
                        set.weight,
                        measurementType
                      )}
                    </Text>
                  </HStack>
                  <Button
                    size="xs"
                    colorPalette="orange"
                    variant="ghost"
                    onClick={() => onUncompleteSet(exerciseIndex, setIndex)}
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
                    {checkEditMode(exerciseIndex, setIndex) ? (
                      <HStack gap={2} flex="1" minW={0}>
                        {showReps && (
                          <NumberInputRoot
                            size="sm"
                            value={set.reps?.toString() || ''}
                            onValueChange={({ value }) => {
                              if (value.trim() === '') return;
                              const n = parseInt(value, 10);
                              if (Number.isNaN(n)) return;
                              onUpdateSet(exerciseIndex, setIndex, { reps: n });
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
                              aria-label={translateExerciseMeasurement(
                                'repsAria'
                              )}
                            />
                          </NumberInputRoot>
                        )}
                        {(showWeight || showDuration) && (
                          <NumberInputRoot
                            size="sm"
                            value={
                              weightDraftBySet[
                                getSetEditKey(exerciseIndex, setIndex)
                              ] ?? String(set.weight ?? 0)
                            }
                            onValueChange={({ value }) => {
                              const key = getSetEditKey(
                                exerciseIndex,
                                setIndex
                              );
                              onWeightDraftChange(key, value);
                              if (value.trim() === '') return;
                              const n = parseFloat(value);
                              if (Number.isNaN(n)) return;
                              onUpdateSet(exerciseIndex, setIndex, {
                                weight: n,
                              });
                            }}
                            min={0}
                            max={showDuration ? 600 : 500}
                            step={showDuration ? 1 : 0.5}
                            clampValueOnBlur={false}
                            disabled={false}
                            flex="1"
                            minW="4.5rem"
                          >
                            <NumberInputField
                              textAlign="center"
                              aria-label={translateExerciseMeasurement(
                                showDuration ? 'timeAria' : 'weightAria'
                              )}
                            />
                          </NumberInputRoot>
                        )}
                      </HStack>
                    ) : (
                      <HStack gap={4} align="baseline" flexWrap="wrap">
                        {showReps && (
                          <HStack gap={1} align="baseline">
                            <Text fontSize="xs" color={secondaryTextFg}>
                              {translateExerciseMeasurement('repsLabel')}
                            </Text>
                            <Text fontSize="md" fontWeight="semibold">
                              {set.reps || 0}
                            </Text>
                          </HStack>
                        )}
                        {showWeight && (
                          <HStack gap={1} align="baseline">
                            <Text fontSize="xs" color={secondaryTextFg}>
                              {translateExerciseMeasurement('weightLabel')}
                            </Text>
                            <Text fontSize="md" fontWeight="semibold">
                              {formatLoadValue(set.weight || 0, 'weight')}
                            </Text>
                          </HStack>
                        )}
                        {showDuration && (
                          <HStack gap={1} align="baseline">
                            <Text fontSize="xs" color={secondaryTextFg}>
                              {translateExerciseMeasurement('timeLabel')}
                            </Text>
                            <Text fontSize="md" fontWeight="semibold">
                              {formatLoadValue(set.weight || 0, 'duration')}
                            </Text>
                          </HStack>
                        )}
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
                        checkEditMode(exerciseIndex, setIndex)
                          ? 'solid'
                          : 'outline'
                      }
                      colorPalette="blue"
                      onClick={() =>
                        onToggleSetEditMode(exerciseIndex, setIndex)
                      }
                      aria-label="Muokkaa sarjaa"
                    >
                      <Edit size={14} />
                    </IconButton>
                    <Button
                      size="sm"
                      colorPalette="green"
                      onClick={() => onCompleteSet(exerciseIndex, setIndex)}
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
        </m.div>
      ))}
    </VStack>
  );
}
