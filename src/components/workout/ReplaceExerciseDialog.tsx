'use client';

import { Button, VStack, HStack, Text, Card } from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Separator } from '@chakra-ui/react';
import { Exercise, WorkoutProgram } from '@/types';
import type { ReplaceExerciseDialogState } from '@/components/workout/workoutViewState';
import { ReplaceExerciseChoicePanel } from '@/components/workout/ReplaceExerciseChoicePanel';
import { ReplaceExerciseManualPanel } from '@/components/workout/ReplaceExerciseManualPanel';
import { ReplaceExerciseAiPanel } from '@/components/workout/ReplaceExerciseAiPanel';

interface ReplaceExerciseDialogProps {
  state: ReplaceExerciseDialogState;
  activeProgram: WorkoutProgram | null;
  secondaryTextFg: string;
  tertiaryTextFg: string;
  emphasisTextFg: string;
  accentPurpleHeadingFg: string;
  accentPurpleSoftFg: string;
  accentBlueSoftFg: string;
  weekSummaryTitleFg: string;
  ongoingSubFg: string;
  onClose: () => void;
  onFetchAISuggestions: () => void;
  onOpenManualSelection: () => void;
  onSearchTermChange: (searchTerm: string) => void;
  onSelectManualExercise: (exercise: Exercise) => void;
  onSelectSuggestion: (
    suggestion: ReplaceExerciseDialogState['suggestions'][number]
  ) => void;
  onReplaceExercise: (replaceInTemplate: boolean) => void;
  onGoBackToSuggestions: () => void;
  onGoBackToChoice: () => void;
}

export function ReplaceExerciseDialog({
  state,
  activeProgram,
  secondaryTextFg,
  tertiaryTextFg,
  emphasisTextFg,
  accentPurpleHeadingFg,
  accentPurpleSoftFg,
  accentBlueSoftFg,
  weekSummaryTitleFg,
  ongoingSubFg,
  onClose,
  onFetchAISuggestions,
  onOpenManualSelection,
  onSearchTermChange,
  onSelectManualExercise,
  onSelectSuggestion,
  onReplaceExercise,
  onGoBackToSuggestions,
  onGoBackToChoice,
}: ReplaceExerciseDialogProps) {
  return (
    <DialogRoot
      open={state.isOpen}
      onOpenChange={({ open }) => !open && onClose()}
      size="xl"
    >
      <DialogContent>
        <DialogHeader>Korvaa liike: {state.exercise.name}</DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <VStack gap={4} align="stretch">
            {state.mode === 'choice' && (
              <ReplaceExerciseChoicePanel
                secondaryTextFg={secondaryTextFg}
                accentPurpleHeadingFg={accentPurpleHeadingFg}
                accentPurpleSoftFg={accentPurpleSoftFg}
                accentBlueSoftFg={accentBlueSoftFg}
                weekSummaryTitleFg={weekSummaryTitleFg}
                onFetchAISuggestions={onFetchAISuggestions}
                onOpenManualSelection={onOpenManualSelection}
              />
            )}

            {state.mode === 'manual' && !state.showReplaceOptions && (
              <ReplaceExerciseManualPanel
                exerciseId={state.exercise.id}
                searchTerm={state.searchTerm}
                secondaryTextFg={secondaryTextFg}
                onSearchTermChange={onSearchTermChange}
                onSelectManualExercise={onSelectManualExercise}
              />
            )}

            {state.mode === 'ai' && !state.showReplaceOptions && (
              <ReplaceExerciseAiPanel
                exerciseName={state.exercise.name}
                loading={state.loading}
                suggestions={state.suggestions}
                secondaryTextFg={secondaryTextFg}
                tertiaryTextFg={tertiaryTextFg}
                emphasisTextFg={emphasisTextFg}
                onOpenManualSelection={onOpenManualSelection}
                onSelectSuggestion={onSelectSuggestion}
              />
            )}

            {state.showReplaceOptions && state.selectedSuggestion && (
              <VStack gap={6} align="stretch">
                <VStack gap={3} align="stretch">
                  <Text fontSize="md" fontWeight="semibold">
                    Valittu liike: {state.selectedSuggestion.name}
                  </Text>
                  {state.selectedSuggestion.reason !==
                    'Manuaalisesti valittu' && (
                    <Text fontSize="sm" color={secondaryTextFg}>
                      {state.selectedSuggestion.reason}
                    </Text>
                  )}
                </VStack>

                <Separator />

                <VStack gap={4} align="stretch">
                  <Text fontSize="md" fontWeight="semibold">
                    Miten haluat korvata liikkeen?
                  </Text>

                  <VStack gap={3} align="stretch">
                    <Card.Root
                      variant="outline"
                      cursor="pointer"
                      onClick={() => onReplaceExercise(false)}
                      _hover={{ borderColor: 'blue.300', bg: 'blue.50' }}
                    >
                      <Card.Body py={4}>
                        <VStack gap={2} align="start">
                          <Text fontWeight="semibold" color={accentBlueSoftFg}>
                            🔄 Korvaa vain tässä treenissä
                          </Text>
                          <Text fontSize="sm" color={secondaryTextFg}>
                            Liike korvataan vain tälle treenikerralle.
                            Treeniohjelma pysyy ennallaan.
                          </Text>
                        </VStack>
                      </Card.Body>
                    </Card.Root>

                    {activeProgram && (
                      <Card.Root
                        variant="outline"
                        cursor="pointer"
                        onClick={() => onReplaceExercise(true)}
                        _hover={{
                          borderColor: 'orange.300',
                          bg: 'orange.50',
                        }}
                      >
                        <Card.Body py={4}>
                          <VStack gap={2} align="start">
                            <Text fontWeight="semibold" color={ongoingSubFg}>
                              💾 Korvaa myös ohjelmassa
                            </Text>
                            <Text fontSize="sm" color={secondaryTextFg}>
                              Liike korvataan tässä treenissä JA päivitetään
                              pysyvästi ohjelmaan &quot;{activeProgram.name}
                              &quot;.
                            </Text>
                          </VStack>
                        </Card.Body>
                      </Card.Root>
                    )}
                  </VStack>
                </VStack>
              </VStack>
            )}
          </VStack>
        </DialogBody>
        <DialogFooter>
          {state.showReplaceOptions ? (
            <HStack gap={3} w="full" justify="flex-end">
              <Button
                variant="outline"
                colorPalette="gray"
                onClick={onGoBackToSuggestions}
              >
                Takaisin
              </Button>
              <Button variant="outline" colorPalette="red" onClick={onClose}>
                Peruuta
              </Button>
            </HStack>
          ) : state.mode !== 'choice' ? (
            <HStack gap={3} w="full" justify="flex-end">
              <Button
                variant="outline"
                colorPalette="gray"
                onClick={onGoBackToChoice}
              >
                Takaisin
              </Button>
              <Button variant="outline" colorPalette="red" onClick={onClose}>
                Peruuta
              </Button>
            </HStack>
          ) : (
            <Button variant="outline" colorPalette="red" onClick={onClose}>
              Peruuta
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
