'use client';

import { Box, VStack, HStack, Text, Badge } from '@chakra-ui/react';
import { WorkoutProgram, WorkoutTemplate } from '@/types';
import { workoutsLabel } from '@/lib/finnishPlural';

interface WeeklyWorkoutStats {
  templateCounts: Record<string, number>;
  totalWorkouts: number;
}

interface WeeklyStatsPanelProps {
  activeProgram: WorkoutProgram;
  weeklyStats: WeeklyWorkoutStats;
  weekSummaryBg: string;
  weekSummaryTitleFg: string;
  secondaryTextFg: string;
  tertiaryTextFg: string;
}

export function WeeklyStatsPanel({
  activeProgram,
  weeklyStats,
  weekSummaryBg,
  weekSummaryTitleFg,
  secondaryTextFg,
  tertiaryTextFg,
}: WeeklyStatsPanelProps) {
  return (
    <Box bg={weekSummaryBg} borderRadius="lg" p={3} w="full" maxW="md">
      <VStack gap={2}>
        <Text fontSize="sm" fontWeight="medium" color={weekSummaryTitleFg}>
          📊 Tällä viikolla
        </Text>
        <HStack gap={4} justify="center" flexWrap="wrap">
          {activeProgram.templates.map((template: WorkoutTemplate, index) => {
            // Older templates may lack an id; workouts store `template-<index>` then.
            const templateKey = template.id || `template-${index}`;
            const count = weeklyStats.templateCounts[templateKey] || 0;
            return (
              <HStack key={template.id || template.name} gap={1}>
                <Text fontSize="xs" color={secondaryTextFg}>
                  {template.name}:
                </Text>
                <Badge colorPalette={count > 0 ? 'green' : 'gray'} size="sm">
                  {count}x
                </Badge>
              </HStack>
            );
          })}
        </HStack>
        <Text fontSize="xs" color={tertiaryTextFg}>
          Yhteensä: {workoutsLabel(weeklyStats.totalWorkouts)}
        </Text>
      </VStack>
    </Box>
  );
}
