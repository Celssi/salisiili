'use client';

import {
  Box,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  Badge,
} from '@chakra-ui/react';
import { Alert } from '@/components/ui/alert';
import {
  EQUIP_LABELS,
  GOAL_LABELS,
  StepProps,
} from '@/components/ai-workout-builder/workoutBuilderShared';
import { daysLabel } from '@/lib/finnishPlural';

export function WorkoutBuilderStep3({
  userGoals,
}: Pick<StepProps, 'userGoals'>) {
  const fitnessLabel =
    userGoals.fitnessLevel === 'beginner'
      ? 'Aloittelija'
      : userGoals.fitnessLevel === 'intermediate'
        ? 'Keskitaso'
        : 'Edistynyt';

  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Yhteenveto
        </Heading>

        <Card.Root>
          <Card.Body>
            <VStack gap={3} align="start">
              <HStack>
                <Badge colorPalette="blue">Kuntotaso:</Badge>
                <Text>{fitnessLabel}</Text>
              </HStack>

              <HStack>
                <Badge colorPalette="green">Tavoitteet:</Badge>
                <Text>
                  {userGoals.primaryGoals
                    ?.map(goal => GOAL_LABELS[goal] || goal)
                    .join(', ')}
                </Text>
              </HStack>

              <HStack>
                <Badge colorPalette="purple">Harjoittelu:</Badge>
                <Text>
                  {daysLabel(userGoals.availableDays)}/viikko,{' '}
                  {userGoals.sessionDuration} min/kerta
                </Text>
              </HStack>

              <HStack>
                <Badge colorPalette="orange">Varusteet:</Badge>
                <Text>
                  {userGoals.equipmentAccess
                    ?.map(eq => EQUIP_LABELS[eq] || eq)
                    .join(', ')}
                </Text>
              </HStack>
            </VStack>
          </Card.Body>
        </Card.Root>

        <Alert status="info" mt={4} title="Info">
          <Text fontSize="sm">
            AI luo sinulle henkilökohtaisen harjoitusohjelman näiden tietojen
            perusteella. Ohjelma mukautuu automaattisesti edistymisesi mukaan.
          </Text>
        </Alert>
      </Box>
    </VStack>
  );
}
