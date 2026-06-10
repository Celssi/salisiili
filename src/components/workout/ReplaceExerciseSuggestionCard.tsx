'use client';

import { Card, VStack, HStack, Text, Badge } from '@chakra-ui/react';
import type { Exercise } from '@/types';
import { MuscleGroupBadges } from '@/components/workout/MuscleGroupBadges';

interface ExerciseSuggestion {
  exerciseId: string;
  name: string;
  reason: string;
  similarity: number;
}

interface ReplaceExerciseSuggestionCardProps {
  suggestion: ExerciseSuggestion;
  exercise: Exercise;
  index: number;
  tertiaryTextFg: string;
  emphasisTextFg: string;
  onSelect: (suggestion: ExerciseSuggestion) => void;
}

export function ReplaceExerciseSuggestionCard({
  suggestion,
  exercise,
  index,
  tertiaryTextFg,
  emphasisTextFg,
  onSelect,
}: ReplaceExerciseSuggestionCardProps) {
  return (
    <Card.Root
      variant="outline"
      cursor="pointer"
      onClick={() => onSelect(suggestion)}
      _hover={{
        borderColor: 'blue.300',
        bg: 'blue.50',
      }}
    >
      <Card.Body py={3}>
        <VStack gap={2} align="stretch">
          <HStack justify="space-between" align="start">
            <VStack align="start" gap={1} flex="1">
              <Text fontWeight="semibold" fontSize="md">
                {suggestion.name}
              </Text>
              <MuscleGroupBadges muscleGroups={exercise.muscle_groups} />
              {exercise.equipment && (
                <Text fontSize="xs" color={tertiaryTextFg}>
                  Välineet: {exercise.equipment}
                </Text>
              )}
            </VStack>
            <VStack gap={1} align="end" flexShrink={0}>
              <Badge
                colorPalette={
                  suggestion.similarity >= 80
                    ? 'green'
                    : suggestion.similarity >= 60
                      ? 'orange'
                      : 'gray'
                }
                size="sm"
              >
                {suggestion.similarity}% samankaltainen
              </Badge>
              <Badge colorPalette="purple" size="sm" variant="outline">
                #{index + 1} suositus
              </Badge>
            </VStack>
          </HStack>
          <Text fontSize="sm" color={emphasisTextFg}>
            {suggestion.reason}
          </Text>
        </VStack>
      </Card.Body>
    </Card.Root>
  );
}
