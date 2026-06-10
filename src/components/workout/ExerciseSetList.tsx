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
} from '@chakra-ui/react';
import { m } from 'framer-motion';
import { Check, X, Edit } from 'lucide-react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { ExerciseSet, WorkoutExercise } from '@/types';
import { getSetEditKey } from '@/components/workout/setEditUtils';

interface ExerciseSetListProps {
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

export function ExerciseSetList({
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
  return (
    <VStack gap={{ base: 2, md: 2 }}>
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
                    <Text fontSize="sm" fontWeight="medium" color={setMetaFg}>
                      {set.reps} × {set.weight}kg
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
                            aria-label="Toistot"
                          />
                        </NumberInputRoot>
                        <NumberInputRoot
                          size="sm"
                          value={
                            weightDraftBySet[
                              getSetEditKey(exerciseIndex, setIndex)
                            ] ?? String(set.weight ?? 0)
                          }
                          onValueChange={({ value }) => {
                            const key = getSetEditKey(exerciseIndex, setIndex);
                            onWeightDraftChange(key, value);
                            if (value.trim() === '') return;
                            const n = parseFloat(value);
                            if (Number.isNaN(n)) return;
                            onUpdateSet(exerciseIndex, setIndex, {
                              weight: n,
                            });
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
                      <HStack gap={4} align="baseline" flexWrap="wrap">
                        <HStack gap={1} align="baseline">
                          <Text fontSize="xs" color={secondaryTextFg}>
                            Toistot
                          </Text>
                          <Text fontSize="md" fontWeight="semibold">
                            {set.reps || 0}
                          </Text>
                        </HStack>
                        <HStack gap={1} align="baseline">
                          <Text fontSize="xs" color={secondaryTextFg}>
                            Paino
                          </Text>
                          <Text fontSize="md" fontWeight="semibold">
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
