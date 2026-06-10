'use client';

import { HStack, Badge } from '@chakra-ui/react';
import { translateMuscleGroup } from '@/types';

interface MuscleGroupBadgesProps {
  muscleGroups: string[];
  size?: 'sm' | 'md';
  colorPalette?: string;
  variant?: 'subtle' | 'solid' | 'outline';
  maxItems?: number;
}

export function MuscleGroupBadges({
  muscleGroups,
  size = 'sm',
  colorPalette = 'blue',
  variant,
  maxItems,
}: MuscleGroupBadgesProps) {
  const groups = maxItems ? muscleGroups.slice(0, maxItems) : muscleGroups;

  return (
    <HStack gap={2} wrap="wrap">
      {groups.map(muscle => (
        <Badge
          key={muscle}
          size={size}
          colorPalette={colorPalette}
          variant={variant}
        >
          {translateMuscleGroup(muscle)}
        </Badge>
      ))}
    </HStack>
  );
}
