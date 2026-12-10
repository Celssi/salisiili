'use client';

import type { CSSProperties } from 'react';
import { Box, Heading, VStack, HStack, Text, Card } from '@chakra-ui/react';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  StatRoot,
  StatLabel,
  StatValueText,
  StatHelpText,
  StatUpTrend,
  StatDownTrend,
} from '@/components/ui/stat';
import { TrendingUp } from 'lucide-react';
import { UserExerciseStats, DEFAULT_EXERCISES } from '@/types';
import { ExerciseProgressChartSvg } from '@/components/ExerciseProgressChartSvg';
import { workoutsLabel } from '@/lib/finnishPlural';

export interface ProgressData {
  date: Date;
  weight: number;
}

function getExerciseName(exerciseId: string): string {
  const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
  return exercise?.name || exerciseId;
}

function calculateWeightIncrease(progressData: ProgressData[]): number {
  if (progressData.length < 2) return 0;
  return progressData[progressData.length - 1].weight - progressData[0].weight;
}

interface ExerciseProgressChartProps {
  progressData: ProgressData[];
  exerciseStats: UserExerciseStats[];
  selectedExercise: string;
  onSelectExercise: (exerciseId: string) => void;
  selectStyleExercise: CSSProperties;
  hoveredPoint: number | null;
  onHoverPoint: (index: number | null) => void;
}

export function ExerciseProgressChart({
  progressData,
  exerciseStats,
  selectedExercise,
  onSelectExercise,
  selectStyleExercise,
  hoveredPoint,
  onHoverPoint,
}: ExerciseProgressChartProps) {
  const chartCardBg = useColorModeValue('white', 'gray.800');
  const chartCardBorder = useColorModeValue('gray.200', 'gray.600');
  const chartGridStroke = useColorModeValue('#f1f5f9', '#3d4554');
  const chartAxisFill = useColorModeValue('#64748b', '#cbd5e1');
  const chartStrongFill = useColorModeValue('#1a202c', '#f1f5f9');
  const chartPointCenterFill = useColorModeValue('#ffffff', '#2d343e');
  const chartLabelRectFill = useColorModeValue('#ffffff', '#2d343e');
  const chartLabelRectStroke = useColorModeValue('#e2e8f0', '#4b5563');
  const chartTooltipFill = useColorModeValue(
    'rgba(26, 32, 44, 0.95)',
    'rgba(30, 35, 42, 0.98)'
  );
  const progressCaptionColor = useColorModeValue('gray.600', 'gray.300');
  const chartEmptyTitleColor = useColorModeValue('gray.600', 'gray.300');
  const chartEmptySubColor = useColorModeValue('gray.600', 'gray.400');
  const weightIncrease = calculateWeightIncrease(progressData);

  return (
    <Card.Root>
      <Card.Header>
        <HStack justify="space-between" align="center">
          <HStack gap={2}>
            <TrendingUp size={20} />
            <Heading size="md">Kehitys</Heading>
          </HStack>
          <select
            aria-label="Valitse liike"
            value={selectedExercise}
            onChange={e => onSelectExercise(e.target.value)}
            style={selectStyleExercise}
          >
            {exerciseStats.map(stat => (
              <option key={stat.exerciseId} value={stat.exerciseId}>
                {getExerciseName(stat.exerciseId)}
              </option>
            ))}
          </select>
        </HStack>
      </Card.Header>
      <Card.Body>
        {progressData.length > 0 ? (
          <VStack gap={4} align="stretch">
            <HStack gap={4}>
              <StatRoot size="sm">
                <StatLabel>Nykyinen paino</StatLabel>
                <StatValueText>
                  {progressData[progressData.length - 1]?.weight || 0}kg
                </StatValueText>
              </StatRoot>
              <StatRoot size="sm">
                <StatLabel>Kehitys</StatLabel>
                <StatValueText>
                  <HStack gap={1}>
                    {weightIncrease >= 0 ? <StatUpTrend /> : <StatDownTrend />}
                    <Text>{Math.abs(weightIncrease)}kg</Text>
                  </HStack>
                </StatValueText>
                <StatHelpText>
                  {workoutsLabel(progressData.length)}
                </StatHelpText>
              </StatRoot>
            </HStack>

            <Box>
              <Text fontSize="sm" color={progressCaptionColor} mb={4}>
                Painokehitys viimeisten {progressData.length} treenin aikana:
              </Text>
              {progressData.length > 1 ? (
                <Box
                  position="relative"
                  bg={chartCardBg}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor={chartCardBorder}
                  p={4}
                  shadow="sm"
                  height={{ base: '200px', md: '280px' }}
                >
                  <ExerciseProgressChartSvg
                    progressData={progressData}
                    chartGridStroke={chartGridStroke}
                    chartAxisFill={chartAxisFill}
                    chartStrongFill={chartStrongFill}
                    chartPointCenterFill={chartPointCenterFill}
                    chartLabelRectFill={chartLabelRectFill}
                    chartLabelRectStroke={chartLabelRectStroke}
                    chartTooltipFill={chartTooltipFill}
                    hoveredPoint={hoveredPoint}
                    onHoverPoint={onHoverPoint}
                  />
                </Box>
              ) : (
                <Box
                  bg={chartCardBg}
                  borderRadius="xl"
                  border="1px solid"
                  borderColor={chartCardBorder}
                  p={8}
                  textAlign="center"
                  shadow="sm"
                >
                  <Text color={chartEmptyTitleColor} fontSize="sm" mb={2}>
                    📈 Painokehityksen seuranta
                  </Text>
                  <Text color={chartEmptySubColor} fontSize="xs">
                    Tarvitaan vähintään 2 treeniä kaavion näyttämiseen
                  </Text>
                </Box>
              )}
            </Box>
          </VStack>
        ) : (
          <Text color={chartEmptySubColor}>
            Ei kehitystietoja saatavilla valitulle liikkeelle
          </Text>
        )}
      </Card.Body>
    </Card.Root>
  );
}
