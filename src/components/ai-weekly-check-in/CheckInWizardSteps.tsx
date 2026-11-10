'use client';

import {
  Box,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Slider } from '@/components/ui/slider';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import {
  TrendingUp,
  Calendar,
  CheckCircle,
  AlertTriangle,
  ThumbsUp,
} from 'lucide-react';
import { WeeklyCheckInQuestions } from '@/lib/aiService';
import type {
  WeeklyCheckInAIResponse,
  WeeklyCheckInWeightAdjustment,
  WeeklyCheckInSetRepAdjustment,
  WeeklyCheckInExerciseChange,
} from '@/types/ai';

interface StepProps {
  answers: WeeklyCheckInQuestions;
  secondaryTextFg: string;
  tertiaryTextFg: string;
  onSliderChange: (field: keyof WeeklyCheckInQuestions, value: number) => void;
  onTextChange: (field: keyof WeeklyCheckInQuestions, value: string) => void;
  onCheckboxChange: (
    field: keyof WeeklyCheckInQuestions,
    value: boolean
  ) => void;
}

function RatingSlider({
  label,
  minLabel,
  maxLabel,
  value,
  colorPalette,
  tertiaryTextFg,
  onChange,
}: {
  label: string;
  minLabel: string;
  maxLabel: string;
  value: number;
  colorPalette: string;
  tertiaryTextFg: string;
  onChange: (value: number) => void;
}) {
  return (
    <VStack gap={3} w="100%" align="stretch">
      <Box width="100%">
        {/* The slider renders its own label, so the thumb's aria-labelledby
            points to an element that exists. Value, shown text and the
            submitted answer all come from the same `value` prop. */}
        <Slider
          label={label}
          value={[value]}
          onValueChange={({ value: v }) => onChange(v[0])}
          getAriaValueText={() => `${value} / 10`}
          min={1}
          max={10}
          step={1}
          colorPalette={colorPalette}
        />
      </Box>
      <HStack justify="space-between" width="100%" fontSize="sm" aria-hidden>
        <Text>{minLabel}</Text>
        <Text>{maxLabel}</Text>
      </HStack>
      <Text
        textAlign="center"
        fontSize="sm"
        color={tertiaryTextFg}
        fontWeight="medium"
        aria-hidden
      >
        Valittu: {value}
      </Text>
    </VStack>
  );
}

export function CheckInStep1({
  answers,
  secondaryTextFg,
  tertiaryTextFg,
  onSliderChange,
}: Pick<
  StepProps,
  'answers' | 'secondaryTextFg' | 'tertiaryTextFg' | 'onSliderChange'
>) {
  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 1: Perustila
        </Heading>
        <Text color={secondaryTextFg} mb={6}>
          Kerro miltä harjoittelu on tuntunut viimeisen viikon aikana.
        </Text>
      </Box>

      <VStack gap={6}>
        <RatingSlider
          label="Kuinka vaikealta harjoittelu on tuntunut? (1-10)"
          minLabel="Helppo (1)"
          maxLabel="Vaikea (10)"
          value={answers.difficultyRating}
          colorPalette="red"
          tertiaryTextFg={tertiaryTextFg}
          onChange={v => onSliderChange('difficultyRating', v)}
        />
        <RatingSlider
          label="Kuinka nautinnollista harjoittelu on ollut? (1-10)"
          minLabel="Tylsää (1)"
          maxLabel="Kivaa (10)"
          value={answers.enjoymentRating}
          colorPalette="green"
          tertiaryTextFg={tertiaryTextFg}
          onChange={v => onSliderChange('enjoymentRating', v)}
        />
      </VStack>
    </VStack>
  );
}

export function CheckInStep2({
  answers,
  secondaryTextFg,
  tertiaryTextFg,
  onSliderChange,
}: Pick<
  StepProps,
  'answers' | 'secondaryTextFg' | 'tertiaryTextFg' | 'onSliderChange'
>) {
  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 2: Energia ja edistyminen
        </Heading>
        <Text color={secondaryTextFg} mb={6}>
          Arvioi energiatasoasi ja tyytyväisyyttäsi edistymiseesi.
        </Text>
      </Box>

      <VStack gap={6}>
        <RatingSlider
          label="Millainen energiataso sinulla on ollut? (1-10)"
          minLabel="Väsynyt (1)"
          maxLabel="Energinen (10)"
          value={answers.energyLevel}
          colorPalette="orange"
          tertiaryTextFg={tertiaryTextFg}
          onChange={v => onSliderChange('energyLevel', v)}
        />
        <RatingSlider
          label="Kuinka tyytyväinen olet edistymiseesi? (1-10)"
          minLabel="Tyytymätön (1)"
          maxLabel="Tyytyväinen (10)"
          value={answers.progressSatisfaction}
          colorPalette="blue"
          tertiaryTextFg={tertiaryTextFg}
          onChange={v => onSliderChange('progressSatisfaction', v)}
        />
      </VStack>
    </VStack>
  );
}

export function CheckInStep3({
  answers,
  secondaryTextFg,
  onTextChange,
  onCheckboxChange,
}: Pick<
  StepProps,
  'answers' | 'secondaryTextFg' | 'onTextChange' | 'onCheckboxChange'
>) {
  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 3: Palaute ja tavoitteet
        </Heading>
        <Text color={secondaryTextFg} mb={6}>
          Kerro kokemuksistasi ja mahdollisista tavoitemuutoksista.
        </Text>
      </Box>

      <VStack gap={6}>
        <Field label="Mitä haasteita olet kohdannut? (Valinnainen)">
          <Textarea
            placeholder="Esim. kiire, väsymys, tekniikat..."
            value={answers.challenges}
            onChange={e => onTextChange('challenges', e.target.value)}
          />
        </Field>

        <Field label="Mitä onnistumisia haluat jakaa? (Valinnainen)">
          <Textarea
            placeholder="Esim. uudet ennätykset, parantunut tekniikka..."
            value={answers.achievements}
            onChange={e => onTextChange('achievements', e.target.value)}
          />
        </Field>

        <Box>
          <Checkbox
            checked={answers.goalsChanged}
            onCheckedChange={details =>
              onCheckboxChange('goalsChanged', Boolean(details.checked))
            }
          >
            Tavoitteeni ovat muuttuneet
          </Checkbox>
        </Box>

        {answers.goalsChanged && (
          <Field label="Kerro uusista tavoitteistasi">
            <Textarea
              placeholder="Mitä uusia tavoitteita sinulla on?"
              value={answers.newGoals}
              onChange={e => onTextChange('newGoals', e.target.value)}
            />
          </Field>
        )}
      </VStack>
    </VStack>
  );
}

interface CheckInRecommendationsProps {
  recommendations: WeeklyCheckInAIResponse;
  secondaryTextFg: string;
}

export function CheckInRecommendations({
  recommendations,
  secondaryTextFg,
}: CheckInRecommendationsProps) {
  return (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          AI:n suositukset
        </Heading>
        <Text color={secondaryTextFg} mb={4}>
          Vaihe 4: Analyysin perusteella seuraavat muutokset tehdään ohjelmaasi:
        </Text>
      </Box>

      <VStack gap={4} align="stretch">
        <Alert status="info" title="Info">
          <Text>
            {recommendations.recommendations?.motivationalMessage ||
              'Hyvää työtä! Jatka samaan malliin.'}
          </Text>
        </Alert>

        {(recommendations.recommendations?.weightAdjustments?.length ?? 0) >
          0 && (
          <Card.Root>
            <Card.Header>
              <HStack>
                <TrendingUp size={20} />
                <Heading as="h3" size="sm">
                  Painojen säädöt
                </Heading>
              </HStack>
            </Card.Header>
            <Card.Body>
              <VStack gap={2} align="stretch">
                {recommendations.recommendations?.weightAdjustments?.map(
                  (adj: WeeklyCheckInWeightAdjustment) => (
                    <Box key={adj.exerciseId}>
                      <HStack>
                        <CheckCircle size={16} color="green" />
                        <Text>
                          {adj.exerciseId}: {adj.currentWeight}kg →{' '}
                          {adj.recommendedWeight}kg
                        </Text>
                      </HStack>
                      <Text fontSize="sm" color={secondaryTextFg} ml={6}>
                        {adj.reason}
                      </Text>
                    </Box>
                  )
                )}
              </VStack>
            </Card.Body>
          </Card.Root>
        )}

        {(recommendations.recommendations?.setRepAdjustments?.length ?? 0) >
          0 && (
          <Card.Root>
            <Card.Header>
              <HStack>
                <AlertTriangle size={20} />
                <Heading as="h3" size="sm">
                  Sarja- ja toistomäärät
                </Heading>
              </HStack>
            </Card.Header>
            <Card.Body>
              <VStack gap={2} align="stretch">
                {recommendations.recommendations?.setRepAdjustments?.map(
                  (adj: WeeklyCheckInSetRepAdjustment) => (
                    <Box
                      key={`${adj.exerciseId}-${adj.currentSets}x${adj.currentReps}`}
                    >
                      <HStack>
                        <CheckCircle size={16} color="blue" />
                        <Text>
                          {adj.exerciseId}: {adj.currentSets}×{adj.currentReps}{' '}
                          → {adj.recommendedSets}×{adj.recommendedReps}
                        </Text>
                      </HStack>
                      <Text fontSize="sm" color={secondaryTextFg} ml={6}>
                        {adj.reason}
                      </Text>
                    </Box>
                  )
                )}
              </VStack>
            </Card.Body>
          </Card.Root>
        )}

        {(recommendations.recommendations?.exerciseChanges?.length ?? 0) >
          0 && (
          <Card.Root>
            <Card.Header>
              <HStack>
                <Calendar size={20} />
                <Heading as="h3" size="sm">
                  Liike-muutokset
                </Heading>
              </HStack>
            </Card.Header>
            <Card.Body>
              <VStack gap={2} align="stretch">
                {recommendations.recommendations?.exerciseChanges?.map(
                  (change: WeeklyCheckInExerciseChange) => (
                    <Box
                      key={`${change.action}-${change.exerciseId}-${change.newExerciseId ?? ''}`}
                    >
                      <HStack>
                        <CheckCircle size={16} color="purple" />
                        <Text>
                          {change.action === 'add' &&
                            `Lisätään: ${change.newExerciseId}`}
                          {change.action === 'remove' &&
                            `Poistetaan: ${change.exerciseId}`}
                          {change.action === 'replace' &&
                            `Vaihdetaan ${change.exerciseId} → ${change.newExerciseId}`}
                        </Text>
                      </HStack>
                      <Text fontSize="sm" color={secondaryTextFg} ml={6}>
                        {change.reason}
                      </Text>
                    </Box>
                  )
                )}
              </VStack>
            </Card.Body>
          </Card.Root>
        )}

        <Card.Root>
          <Card.Header>
            <HStack>
              <ThumbsUp size={20} />
              <Heading as="h3" size="sm">
                Seuraavan viikon fokus
              </Heading>
            </HStack>
          </Card.Header>
          <Card.Body>
            <Text>
              {recommendations.recommendations?.nextWeekFocus ||
                'Jatka hyvää työtä!'}
            </Text>
          </Card.Body>
        </Card.Root>
      </VStack>
    </VStack>
  );
}
