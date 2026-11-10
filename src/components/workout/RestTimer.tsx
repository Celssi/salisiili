'use client';

import { HStack, Text, Box, IconButton } from '@chakra-ui/react';
import { X } from 'lucide-react';

interface RestTimerProps {
  isResting: boolean;
  restTimer: number;
  workoutElapsedTime: number;
  formatTime: (seconds: number) => string;
  formatWorkoutDuration: (totalSeconds: number) => string;
  onStopRest: () => void;
}

export function RestTimer({
  isResting,
  restTimer,
  workoutElapsedTime,
  formatTime,
  formatWorkoutDuration,
  onStopRest,
}: RestTimerProps) {
  return (
    <HStack
      position="fixed"
      top={{ base: 4, md: 6 }}
      right={{ base: 4, md: 6 }}
      zIndex={1000}
      gap={2}
      align="center"
    >
      {isResting && (
        <HStack
          bg="#c2410c"
          color="white"
          ps={3}
          pe={1}
          py={1}
          borderRadius="full"
          boxShadow="lg"
          fontFamily="mono"
          fontSize={{ base: 'md', md: 'lg' }}
          fontWeight="bold"
          gap={2}
          align="center"
        >
          <Text lineHeight={1}>💤 {formatTime(restTimer)}</Text>
          <IconButton
            aria-label="Pysäytä palautumisajastin"
            onClick={onStopRest}
            size="xs"
            variant="ghost"
            color="white"
            _hover={{ bg: 'whiteAlpha.300' }}
            borderRadius="full"
            minW="44px"
            minH="44px"
            p={0}
          >
            <X size={18} aria-hidden />
          </IconButton>
        </HStack>
      )}

      <Box
        bg="blue.700"
        color="white"
        px={4}
        py={2}
        borderRadius="full"
        boxShadow="lg"
        fontFamily="mono"
        fontSize={{ base: 'md', md: 'lg' }}
        fontWeight="bold"
        display="flex"
        alignItems="center"
        lineHeight={1}
      >
        ⏱️ {formatWorkoutDuration(workoutElapsedTime)}
      </Box>
    </HStack>
  );
}
