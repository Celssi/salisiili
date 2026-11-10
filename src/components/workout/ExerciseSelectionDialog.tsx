'use client';

import {
  Button,
  VStack,
  HStack,
  Text,
  Card,
  SimpleGrid,
  Badge,
} from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus } from 'lucide-react';
import { Exercise, DEFAULT_EXERCISES, translateMuscleGroup } from '@/types';
import { exercisesLabel } from '@/lib/finnishPlural';

interface ExerciseSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  selectedExercises: Exercise[];
  onToggleExercise: (exercise: Exercise) => void;
  onAddExercises: () => void;
  secondaryTextFg: string;
}

export function ExerciseSelectionDialog({
  open,
  onClose,
  selectedExercises,
  onToggleExercise,
  onAddExercises,
  secondaryTextFg,
}: ExerciseSelectionDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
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
              {DEFAULT_EXERCISES.map(exercise => {
                const isSelected = selectedExercises.some(
                  e => e.id === exercise.id
                );
                return (
                  <Card.Root
                    key={exercise.id}
                    variant="outline"
                    cursor="pointer"
                    onClick={() => onToggleExercise(exercise)}
                    bg={isSelected ? 'blue.50' : 'white'}
                    borderColor={isSelected ? 'blue.200' : 'gray.200'}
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
                          checked={isSelected}
                          colorPalette="blue"
                          onCheckedChange={() => onToggleExercise(exercise)}
                          // The card itself toggles too; keep one toggle per click.
                          onClick={e => e.stopPropagation()}
                          inputProps={{ 'aria-label': exercise.name }}
                          p={2}
                          m={-2}
                        />
                      </HStack>
                    </Card.Body>
                  </Card.Root>
                );
              })}
            </SimpleGrid>
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Peruuta
          </Button>
          <Button
            colorPalette="blue"
            onClick={onAddExercises}
            disabled={selectedExercises.length === 0}
          >
            <Plus size={16} />
            Lisää {exercisesLabel(selectedExercises.length)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
