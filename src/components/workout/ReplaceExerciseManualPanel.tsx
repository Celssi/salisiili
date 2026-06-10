'use client';

import {
  Box,
  VStack,
  HStack,
  Text,
  Card,
  IconButton,
  Input,
  Badge,
} from '@chakra-ui/react';
import { Search, X } from 'lucide-react';
import { DEFAULT_EXERCISES, Exercise, translateMuscleGroup } from '@/types';
import { MuscleGroupBadges } from '@/components/workout/MuscleGroupBadges';

interface ReplaceExerciseManualPanelProps {
  exerciseId: string;
  searchTerm: string;
  secondaryTextFg: string;
  onSearchTermChange: (searchTerm: string) => void;
  onSelectManualExercise: (exercise: Exercise) => void;
}

export function ReplaceExerciseManualPanel({
  exerciseId,
  searchTerm,
  onSearchTermChange,
  onSelectManualExercise,
}: ReplaceExerciseManualPanelProps) {
  return (
    <VStack gap={4} align="stretch">
      <Box position="relative">
        <HStack
          bg="gray.50"
          borderRadius="lg"
          px={3}
          py={2}
          border="1px solid"
          borderColor="gray.200"
        >
          <Search size={18} color="gray" />
          <Input
            aria-label="Hae liikettä"
            placeholder="Hae liikettä..."
            value={searchTerm}
            onChange={e => onSearchTermChange(e.target.value)}
            flex={1}
            variant="flushed"
            border="none"
            bg="transparent"
            fontSize="sm"
            _focusVisible={{
              outline: '2px solid',
              outlineColor: 'blue.500',
              outlineOffset: '2px',
            }}
          />
          {searchTerm && (
            <IconButton
              aria-label="Tyhjennä haku"
              size="xs"
              variant="ghost"
              onClick={() => onSearchTermChange('')}
            >
              <X size={14} />
            </IconButton>
          )}
        </HStack>
      </Box>

      <Box maxH="400px" overflowY="auto" pr={2}>
        <VStack gap={2} align="stretch">
          {DEFAULT_EXERCISES.filter(exercise => {
            if (exercise.id === exerciseId) return false;

            const searchLower = searchTerm.toLowerCase();
            if (!searchLower) return true;

            return (
              exercise.name.toLowerCase().includes(searchLower) ||
              exercise.muscle_groups.some(m =>
                translateMuscleGroup(m).toLowerCase().includes(searchLower)
              ) ||
              (exercise.equipment?.toLowerCase().includes(searchLower) ?? false)
            );
          })
            .sort((a, b) => a.name.localeCompare(b.name, 'fi'))
            .map(exercise => (
              <Card.Root
                key={exercise.id}
                variant="outline"
                cursor="pointer"
                onClick={() => onSelectManualExercise(exercise)}
                _hover={{
                  borderColor: 'blue.300',
                  bg: 'blue.50',
                }}
              >
                <Card.Body py={2} px={3}>
                  <HStack justify="space-between" align="center">
                    <VStack align="start" gap={0.5} flex="1">
                      <Text fontWeight="medium" fontSize="sm">
                        {exercise.name}
                      </Text>
                      <MuscleGroupBadges
                        muscleGroups={exercise.muscle_groups}
                        maxItems={2}
                        variant="subtle"
                      />
                      {exercise.equipment && (
                        <Badge size="sm" colorPalette="gray" variant="subtle">
                          {exercise.equipment}
                        </Badge>
                      )}
                    </VStack>
                  </HStack>
                </Card.Body>
              </Card.Root>
            ))}
        </VStack>
      </Box>
    </VStack>
  );
}
