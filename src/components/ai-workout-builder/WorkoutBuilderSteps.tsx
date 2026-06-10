'use client';

import { Box, Heading, VStack, Stack } from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { Field } from '@/components/ui/field';
import {
  PRIMARY_GOAL_OPTIONS,
  SELECT_STYLE,
  StepProps,
  toggleArrayItem,
} from '@/components/ai-workout-builder/workoutBuilderShared';

export { WorkoutBuilderStep2 } from '@/components/ai-workout-builder/WorkoutBuilderStep2';
export { WorkoutBuilderStep3 } from '@/components/ai-workout-builder/WorkoutBuilderStep3';

export function WorkoutBuilderStep1({ userGoals, onGoalChange }: StepProps) {
  return (
    <VStack gap={6} align="stretch" w="full">
      <Box>
        <Heading size="md" mb={4}>
          Perustiedot
        </Heading>

        <VStack gap={4}>
          <Field label="Kuntotasosi">
            <select
              value={userGoals.fitnessLevel || ''}
              onChange={e => onGoalChange('fitnessLevel', e.target.value)}
              style={SELECT_STYLE}
            >
              <option value="">Valitse kuntotaso</option>
              <option value="beginner">Aloittelija</option>
              <option value="intermediate">Keskitaso</option>
              <option value="advanced">Edistynyt</option>
            </select>
          </Field>

          <Field label="Ensisijaiset tavoitteesi">
            <Stack gap={2}>
              {PRIMARY_GOAL_OPTIONS.map(goal => (
                <label key={goal.id}>
                  <input
                    type="checkbox"
                    checked={userGoals.primaryGoals?.includes(goal.id)}
                    onChange={e =>
                      onGoalChange(
                        'primaryGoals',
                        toggleArrayItem(
                          userGoals.primaryGoals,
                          goal.id,
                          e.target.checked
                        )
                      )
                    }
                    style={{ marginRight: '8px' }}
                  />
                  {goal.label}
                </label>
              ))}
            </Stack>
          </Field>

          <Field label="Harjoituspäivät viikossa">
            <NumberInputRoot
              min={1}
              max={7}
              value={userGoals.availableDays?.toString() || ''}
              onValueChange={({ value }) =>
                onGoalChange('availableDays', parseInt(value) || 1)
              }
            >
              <NumberInputField />
            </NumberInputRoot>
          </Field>

          <Field label="Harjoitusaika (min)">
            <NumberInputRoot
              min={15}
              max={180}
              step={15}
              value={userGoals.sessionDuration?.toString() || ''}
              onValueChange={({ value }) =>
                onGoalChange('sessionDuration', parseInt(value) || 15)
              }
            >
              <NumberInputField />
            </NumberInputRoot>
          </Field>
        </VStack>
      </Box>
    </VStack>
  );
}
