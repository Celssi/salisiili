'use client';

import { Button, VStack, Text, Box } from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { Workout } from '@/types';

interface ContinueOngoingWorkoutDialogProps {
  open: boolean;
  onClose: () => void;
  ongoingWorkout: Workout | null;
  secondaryTextFg: string;
  tertiaryTextFg: string;
  onContinue: () => void;
  onDiscard: () => void;
}

export function ContinueOngoingWorkoutDialog({
  open,
  onClose,
  ongoingWorkout,
  secondaryTextFg,
  tertiaryTextFg,
  onContinue,
  onDiscard,
}: ContinueOngoingWorkoutDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
    >
      <DialogContent>
        <DialogHeader>Keskeneräinen treeni löytyi</DialogHeader>
        <DialogBody>
          {ongoingWorkout && (
            <VStack gap={4} align="stretch">
              <Text>
                Sinulla on keskeneräinen treeni{' '}
                {new Date(ongoingWorkout.date.toDate()).toLocaleDateString(
                  'fi-FI',
                  { timeZone: 'Europe/Helsinki' }
                )}{' '}
                alkaen.
              </Text>

              {ongoingWorkout.exercises.length > 0 && (
                <Box>
                  <Text fontWeight="semibold" mb={2}>
                    Liikkeet:
                  </Text>
                  <VStack gap={1} align="stretch">
                    {ongoingWorkout.exercises
                      .slice(0, 3)
                      .map(workoutExercise => (
                        <Text
                          key={workoutExercise.exerciseId}
                          fontSize="sm"
                          color={secondaryTextFg}
                        >
                          • {workoutExercise.exercise.name}
                        </Text>
                      ))}
                    {ongoingWorkout.exercises.length > 3 && (
                      <Text fontSize="sm" color={tertiaryTextFg}>
                        ...ja {ongoingWorkout.exercises.length - 3} muuta
                        liikettä
                      </Text>
                    )}
                  </VStack>
                </Box>
              )}

              <Text fontSize="sm" color={secondaryTextFg}>
                Haluatko jatkaa treenin keskeytyneestä kohdasta vai aloittaa
                uuden treinin?
              </Text>
            </VStack>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" mr={3} onClick={onDiscard}>
            Hylkää ja aloita uusi
          </Button>
          <Button colorPalette="blue" onClick={onContinue}>
            Jatka treeniä
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
