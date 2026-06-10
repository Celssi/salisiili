'use client';

import { Box } from '@chakra-ui/react';

interface OngoingWorkoutIndicatorProps {
  variant: 'desktop' | 'mobile';
}

export function OngoingWorkoutIndicator({
  variant,
}: OngoingWorkoutIndicatorProps) {
  const positionProps =
    variant === 'desktop'
      ? { top: '2px', right: '2px' }
      : {
          top: '50%',
          right: '12px',
          transform: 'translateY(-50%)',
        };

  return (
    <Box
      position="absolute"
      {...positionProps}
      bg="orange.400"
      color="white"
      borderRadius="full"
      width="8px"
      height="8px"
    />
  );
}
