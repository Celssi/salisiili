'use client';

import { Button, VStack, Text } from '@chakra-ui/react';
import { List } from 'lucide-react';
import { DEFAULT_EXERCISES } from '@/types';
import type { ReplaceExerciseDialogState } from '@/components/workout/workoutViewState';
import { ProgressCircleRoot } from '@/components/ui/progress-circle';
import { ReplaceExerciseSuggestionCard } from '@/components/workout/ReplaceExerciseSuggestionCard';

const DEFAULT_EXERCISES_BY_ID = new Map(
  DEFAULT_EXERCISES.map(exercise => [exercise.id, exercise])
);

interface ReplaceExerciseAiPanelProps {
  exerciseName: string;
  loading: boolean;
  suggestions: ReplaceExerciseDialogState['suggestions'];
  secondaryTextFg: string;
  tertiaryTextFg: string;
  emphasisTextFg: string;
  onOpenManualSelection: () => void;
  onSelectSuggestion: (
    suggestion: ReplaceExerciseDialogState['suggestions'][number]
  ) => void;
}

export function ReplaceExerciseAiPanel({
  exerciseName,
  loading,
  suggestions,
  secondaryTextFg,
  tertiaryTextFg,
  emphasisTextFg,
  onOpenManualSelection,
  onSelectSuggestion,
}: ReplaceExerciseAiPanelProps) {
  if (loading) {
    return (
      <VStack gap={4} py={8}>
        <ProgressCircleRoot value={null} color="blue.400" />
        <Text textAlign="center" color={secondaryTextFg}>
          AI etsii sopivia vaihtoehtoja...
        </Text>
      </VStack>
    );
  }

  if (suggestions.length === 0) {
    return (
      <VStack gap={4} py={8}>
        <Text textAlign="center" color={secondaryTextFg}>
          Ei löytynyt sopivia vaihtoehtoja tälle liikkeelle.
        </Text>
        <Button
          variant="outline"
          colorPalette="blue"
          onClick={onOpenManualSelection}
        >
          <List size={16} />
          Valitse manuaalisesti
        </Button>
      </VStack>
    );
  }

  return (
    <>
      <Text fontSize="sm" color={secondaryTextFg}>
        AI suosittelee näitä liikkeitä korvaamaan{' '}
        <Text as="span" fontWeight="semibold">
          {exerciseName}
        </Text>
        :
      </Text>
      <VStack gap={3} align="stretch">
        {suggestions.map((suggestion, index) => {
          const exercise = DEFAULT_EXERCISES_BY_ID.get(suggestion.exerciseId);
          if (!exercise) return null;

          return (
            <ReplaceExerciseSuggestionCard
              key={suggestion.exerciseId}
              suggestion={suggestion}
              exercise={exercise}
              index={index}
              tertiaryTextFg={tertiaryTextFg}
              emphasisTextFg={emphasisTextFg}
              onSelect={onSelectSuggestion}
            />
          );
        })}
      </VStack>
    </>
  );
}
