'use client';

import {
  Badge,
  Box,
  Button,
  Card,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Award, Coffee, Link2, Scale, Trophy } from 'lucide-react';
import { translateMuscleGroup } from '@/types';
import { weeksLabel, workoutsLabel } from '@/lib/finnishPlural';
import {
  formatScore,
  type MuscleBalance,
  type RecordEvent,
  type WeekChain,
} from '@/lib/training';

export type TrainingSummary = {
  chain: WeekChain;
  monthTonnage: number;
  comparison: { emoji: string; text: string } | null;
  balance: MuscleBalance;
  records: RecordEvent[];
};

function Section({
  icon,
  title,
  children,
  secondaryTextFg,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  secondaryTextFg: string;
}) {
  return (
    <VStack align="stretch" gap={1.5}>
      <HStack
        gap={1.5}
        color={secondaryTextFg}
        fontSize="xs"
        fontWeight="semibold"
      >
        {icon}
        <Text textTransform="uppercase" letterSpacing="0.05em">
          {title}
        </Text>
      </HStack>
      {children}
    </VStack>
  );
}

function GoalDots({ done, goal }: { done: number; goal: number }) {
  // One dot per workout of the week, named by its number.
  const slots = Array.from({ length: Math.max(goal, done) }, (_, index) => ({
    id: `treeni-${index + 1}`,
    filled: index < done,
  }));
  return (
    <HStack gap={1.5} aria-label={`${done}/${goal} treeniä`}>
      {slots.map(slot => (
        <Box
          key={slot.id}
          boxSize="14px"
          rounded="full"
          bg={slot.filled ? 'green.500' : 'transparent'}
          borderWidth="2px"
          borderColor={slot.filled ? 'green.500' : 'gray.400'}
        />
      ))}
    </HStack>
  );
}

function formatDay(millis: number): string {
  const date = new Date(millis);
  return `${date.getDate()}.${date.getMonth() + 1}.`;
}

/**
 * The game layer on the home screen. Rest days belong to the programme, so
 * only weeks count, and a week can be paused for illness or a holiday.
 */
export function TrainingPanel({
  summary,
  panelBg,
  homeBorder,
  secondaryTextFg,
  onTogglePause,
}: {
  summary: TrainingSummary;
  panelBg: string;
  homeBorder: string;
  secondaryTextFg: string;
  onTogglePause: () => void;
}) {
  const { chain, balance, records } = summary;
  return (
    <Card.Root
      w="full"
      bg={panelBg}
      borderWidth="1px"
      borderColor={homeBorder}
      rounded="xl"
      boxShadow="sm"
    >
      <Card.Body p={{ base: 4, md: 5 }}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 5, md: 6 }}>
          <Section
            icon={<Link2 size={14} />}
            title="Viikkotavoite"
            secondaryTextFg={secondaryTextFg}
          >
            <HStack justify="space-between" flexWrap="wrap" gap={2}>
              <GoalDots done={chain.thisWeek} goal={chain.goal} />
              <Text fontWeight="semibold">
                {chain.thisWeek}/{chain.goal} treeniä
              </Text>
            </HStack>
            <Text fontSize="sm" color={secondaryTextFg}>
              {chain.paused
                ? 'Tämä viikko on tauko. Lepo kuuluu treeniin.'
                : chain.met
                  ? 'Viikon tavoite täynnä! Muista myös levätä.'
                  : `Vielä ${workoutsLabel(chain.goal - chain.thisWeek)} tällä viikolla. Lepopäivät kuuluvat ohjelmaan.`}
            </Text>
            <HStack justify="space-between" flexWrap="wrap" gap={2}>
              <Text fontSize="sm" fontWeight="medium">
                {chain.chain > 0
                  ? `🔗 Viikkoketju: ${weeksLabel(chain.chain)}`
                  : 'Viikkoketju alkaa, kun tavoite täyttyy.'}
              </Text>
              <Button
                size="xs"
                variant="ghost"
                onClick={onTogglePause}
                title="Sairas- tai lomaviikko ei katkaise ketjua"
              >
                <Coffee size={12} />
                {chain.paused ? 'Peru tauko' : 'Merkitse taukoviikoksi'}
              </Button>
            </HStack>
          </Section>

          <Section
            icon={<Scale size={14} />}
            title="Tässä kuussa nostettu"
            secondaryTextFg={secondaryTextFg}
          >
            <HStack gap={3}>
              <Text fontSize="3xl" lineHeight="1" aria-hidden>
                {summary.comparison?.emoji ?? '🦔'}
              </Text>
              <Box>
                <Text fontSize="xl" fontWeight="bold">
                  {summary.monthTonnage.toLocaleString('fi-FI')} kg
                </Text>
                <Text fontSize="sm" color={secondaryTextFg}>
                  {summary.comparison
                    ? `noin ${summary.comparison.text}`
                    : 'Siili odottaa ensimmäisiä nostoja.'}
                </Text>
              </Box>
            </HStack>
          </Section>

          <Section
            icon={<Award size={14} />}
            title="Lihasryhmien tasapaino"
            secondaryTextFg={secondaryTextFg}
          >
            {balance.balanced ? (
              <Badge colorPalette="green" alignSelf="flex-start" size="md">
                ⚖️ Tasapainoinen viikko
              </Badge>
            ) : null}
            <Text fontSize="sm" color={secondaryTextFg}>
              {balance.trained.length === 0 && balance.missing.length === 0
                ? 'Tasapaino näkyy, kun treenejä on kertynyt.'
                : balance.balanced
                  ? 'Kaikki tavalliset lihasryhmäsi on treenattu tällä viikolla.'
                  : `Vielä tällä viikolla: ${balance.missing.map(translateMuscleGroup).join(', ')}.`}
            </Text>
          </Section>

          <Section
            icon={<Trophy size={14} />}
            title="Viimeisimmät ennätykset"
            secondaryTextFg={secondaryTextFg}
          >
            {records.length === 0 ? (
              <Text fontSize="sm" color={secondaryTextFg}>
                Ennätykset näkyvät tässä. Myös enemmän toistoja samalla painolla
                on ennätys.
              </Text>
            ) : (
              <VStack align="stretch" gap={1}>
                {records.map(record => (
                  <HStack
                    key={`${record.exerciseId}-${record.millis}-${record.score}`}
                    justify="space-between"
                    gap={2}
                    fontSize="sm"
                  >
                    <Text truncate>🎉 {record.exerciseName}</Text>
                    <Text color={secondaryTextFg} flexShrink={0}>
                      {formatScore(record.score, record.type)}
                      {record.type === 'weight' ? ' (arvio)' : ''} ·{' '}
                      {formatDay(record.millis)}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            )}
          </Section>
        </SimpleGrid>
      </Card.Body>
    </Card.Root>
  );
}
