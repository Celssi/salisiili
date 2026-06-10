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
          bg="orange.500"
          color="white"
          px={3}
          py={2}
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
            aria-label="Stop rest timer"
            onClick={onStopRest}
            size="xs"
            variant="ghost"
            color="white"
            _hover={{ bg: 'orange.600' }}
            borderRadius="full"
            minW="auto"
            h="1.5rem"
            p={1}
          >
            <X size={14} />
          </IconButton>
        </HStack>
      )}

      <Box
        bg="blue.600"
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
