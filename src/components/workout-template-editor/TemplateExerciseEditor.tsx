'use client';

import type { CSSProperties } from 'react';
import {
  Box,
  Button,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Flex,
} from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { Field } from '@/components/ui/field';
import { useColorModeValue } from '@/components/ui/color-mode';
import { Trash2, Plus } from 'lucide-react';
import { DEFAULT_EXERCISES } from '@/types';
import {
  getExerciseMeasurementType,
  showsDurationField,
  showsRepsField,
  showsWeightField,
} from '@/lib/exerciseMeasurement';
import { translateExerciseMeasurement } from '@/lib/i18n/exerciseMeasurement';

const SORTED_EXERCISES = DEFAULT_EXERCISES.toSorted((a, b) =>
  a.name.localeCompare(b.name)
);

const SELECT_STYLE: CSSProperties = {
  padding: '8px 12px',
  paddingRight: '48px',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  width: '100%',
  fontSize: '14px',
  backgroundColor: 'white',
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
  backgroundPosition: 'right 12px center',
  backgroundRepeat: 'no-repeat',
  backgroundSize: '16px',
};

interface TemplateExercise {
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
}

interface TemplateExerciseEditorProps {
  exercise: TemplateExercise;
  onUpdate: (field: string, value: string | number) => void;
  onRemove: () => void;
}

function ExerciseNumberInput({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <Box flex="1">
      <Field label={label} display={{ base: 'block', md: 'none' }}>
        <NumberInputRoot
          min={min}
          max={max}
          step={step}
          value={value}
          onValueChange={({ value: v }) =>
            onChange(step ? parseFloat(v) || 0 : parseInt(v) || min)
          }
          size="sm"
        >
          <NumberInputField textAlign="center" />
        </NumberInputRoot>
      </Field>
      <Box display={{ base: 'none', md: 'block' }}>
        <NumberInputRoot
          min={min}
          max={max}
          step={step}
          value={value}
          onValueChange={({ value: v }) =>
            onChange(step ? parseFloat(v) || 0 : parseInt(v) || min)
          }
          size="sm"
        >
          <NumberInputField textAlign="center" />
        </NumberInputRoot>
      </Box>
    </Box>
  );
}

function TemplateExerciseEditor({
  exercise,
  onUpdate,
  onRemove,
}: TemplateExerciseEditorProps) {
  const catalogExercise = DEFAULT_EXERCISES.find(
    item => item.id === exercise.exerciseId
  );
  const measurementType = getExerciseMeasurementType(
    catalogExercise ?? { id: exercise.exerciseId }
  );
  const showReps = showsRepsField(measurementType);
  const showWeight = showsWeightField(measurementType);
  const showDuration = showsDurationField(measurementType);
  const columnHeaderFg = useColorModeValue('gray.600', 'gray.300');

  return (
    <Card.Root width="100%" size="sm">
      <Card.Body w="full">
        <VStack gap={3} w="full">
          <Field label="Liike">
            <select
              value={exercise.exerciseId}
              onChange={e => onUpdate('exerciseId', e.target.value)}
              style={SELECT_STYLE}
            >
              {SORTED_EXERCISES.map(ex => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </Field>

          <Box w="full">
            <Flex
              display={{ base: 'none', md: 'flex' }}
              gap={3}
              mb={2}
              px={2}
              fontSize="sm"
              fontWeight="semibold"
              color={columnHeaderFg}
            >
              <Box flex="1" textAlign="center">
                {translateExerciseMeasurement('setsLabel')}
              </Box>
              {showReps && (
                <Box flex="1" textAlign="center">
                  {translateExerciseMeasurement('repsLabel')}
                </Box>
              )}
              {showWeight && (
                <Box flex="1" textAlign="center">
                  {translateExerciseMeasurement('weightLabel')} (kg)
                </Box>
              )}
              {showDuration && (
                <Box flex="1" textAlign="center">
                  {translateExerciseMeasurement('timeLabel')} (s)
                </Box>
              )}
              <Box w="100px" />
            </Flex>

            <Flex
              direction={{ base: 'column', md: 'row' }}
              gap={3}
              align={{ base: 'stretch', md: 'center' }}
            >
              <ExerciseNumberInput
                label={translateExerciseMeasurement('setsLabel')}
                value={exercise.targetSets?.toString() || ''}
                min={1}
                max={10}
                onChange={v => onUpdate('targetSets', v)}
              />
              {showReps && (
                <ExerciseNumberInput
                  label={translateExerciseMeasurement('repsLabel')}
                  value={exercise.targetReps?.toString() || ''}
                  min={1}
                  max={50}
                  onChange={v => onUpdate('targetReps', v)}
                />
              )}
              {showWeight && (
                <ExerciseNumberInput
                  label={`${translateExerciseMeasurement('weightLabel')} (kg)`}
                  value={(exercise.targetWeight || 0).toString()}
                  min={0}
                  max={500}
                  step={2.5}
                  onChange={v => onUpdate('targetWeight', v)}
                />
              )}
              {showDuration && (
                <ExerciseNumberInput
                  label={`${translateExerciseMeasurement('timeLabel')} (s)`}
                  value={(exercise.targetWeight || 0).toString()}
                  min={0}
                  max={600}
                  step={5}
                  onChange={v => onUpdate('targetWeight', v)}
                />
              )}

              <Button
                size="sm"
                colorPalette="red"
                onClick={onRemove}
                w={{ base: '100%', md: '100px' }}
                flexShrink={0}
              >
                <Trash2 size={16} />
                <Text display={{ base: 'inline', md: 'none' }} ml={2}>
                  Poista liike
                </Text>
              </Button>
            </Flex>
          </Box>
        </VStack>
      </Card.Body>
    </Card.Root>
  );
}

interface TemplateExercisesListProps {
  templateId: string;
  exercises: TemplateExercise[];
  onUpdateExercise: (
    exerciseIndex: number,
    field: string,
    value: string | number
  ) => void;
  onRemoveExercise: (exerciseIndex: number) => void;
  onAddExercise: () => void;
}

export function TemplateExercisesList({
  templateId,
  exercises,
  onUpdateExercise,
  onRemoveExercise,
  onAddExercise,
}: TemplateExercisesListProps) {
  const emptyStateFg = useColorModeValue('gray.600', 'gray.300');

  return (
    <Box>
      <HStack mb={3}>
        <Heading as="h3" size="xs">
          Liikkeet
        </Heading>
        <Box flex="1" />
        <Button size="sm" colorPalette="blue" onClick={onAddExercise}>
          <Plus size={14} />
          Lisää liike
        </Button>
      </HStack>

      <VStack gap={3} w="full">
        {exercises.map((exercise, exerciseIndex) => (
          <TemplateExerciseEditor
            key={`${templateId}-${exercise.exerciseId}-${exercise.targetSets}x${exercise.targetReps}-${exerciseIndex}`}
            exercise={exercise}
            onUpdate={(field, value) =>
              onUpdateExercise(exerciseIndex, field, value)
            }
            onRemove={() => onRemoveExercise(exerciseIndex)}
          />
        ))}

        {exercises.length === 0 && (
          <Text color={emptyStateFg} fontSize="sm" textAlign="center" py={4}>
            Ei liikkeitä. Lisää liike ylläolevasta napista.
          </Text>
        )}
      </VStack>
    </Box>
  );
}
