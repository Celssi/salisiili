'use client';

import {
  Box,
  Heading,
  VStack,
  HStack,
  Textarea,
  SimpleGrid,
} from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { Field } from '@/components/ui/field';
import {
  EQUIPMENT_OPTIONS,
  StepProps,
  toggleArrayItem,
} from '@/components/ai-workout-builder/workoutBuilderShared';

export function WorkoutBuilderStep2({ userGoals, onGoalChange }: StepProps) {
  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Varusteet ja rajoitteet
        </Heading>

        <VStack gap={4}>
          <Field label="Käytettävissä olevat varusteet">
            <SimpleGrid columns={2} gap={2}>
              {EQUIPMENT_OPTIONS.map(equipment => (
                <label key={equipment.id}>
                  <input
                    type="checkbox"
                    checked={userGoals.equipmentAccess?.includes(equipment.id)}
                    onChange={e =>
                      onGoalChange(
                        'equipmentAccess',
                        toggleArrayItem(
                          userGoals.equipmentAccess,
                          equipment.id,
                          e.target.checked
                        )
                      )
                    }
                    style={{ marginRight: '8px' }}
                  />
                  {equipment.label}
                </label>
              ))}
            </SimpleGrid>
          </Field>

          <Field label="Vammat tai rajoitteet (valinnainen)">
            <Textarea
              placeholder="Kerro mahdollisista vammoista tai rajoitteista..."
              value={userGoals.injuries?.join(', ') || ''}
              onChange={e =>
                onGoalChange(
                  'injuries',
                  e.target.value.split(',').flatMap(s => {
                    const trimmed = s.trim();
                    return trimmed ? [trimmed] : [];
                  })
                )
              }
            />
          </Field>

          <HStack gap={4} width="100%">
            <Field label="Nykyinen paino (kg)">
              <NumberInputRoot
                min={30}
                max={200}
                value={userGoals.currentWeight?.toString() || ''}
                onValueChange={({ value }) =>
                  onGoalChange('currentWeight', parseInt(value) || undefined)
                }
              >
                <NumberInputField placeholder="Valinnainen" />
              </NumberInputRoot>
            </Field>

            <Field label="Tavoitepaino (kg)">
              <NumberInputRoot
                min={30}
                max={200}
                value={userGoals.targetWeight?.toString() || ''}
                onValueChange={({ value }) =>
                  onGoalChange('targetWeight', parseInt(value) || undefined)
                }
              >
                <NumberInputField placeholder="Valinnainen" />
              </NumberInputRoot>
            </Field>
          </HStack>
        </VStack>
      </Box>
    </VStack>
  );
}
