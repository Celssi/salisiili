'use client';

import {
  Button,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  Badge,
  SimpleGrid,
  Separator,
} from '@chakra-ui/react';
import { Play, Dumbbell } from 'lucide-react';
import AIWeeklyCheckIn from '@/components/AIWeeklyCheckIn';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { WeeklyStatsPanel } from '@/components/workout/WeeklyStatsPanel';
import type { WeeklyWorkoutStats } from '@/components/workout/workoutViewState';
import {
  DEFAULT_EXERCISES,
  Workout,
  WorkoutProgram,
  WorkoutTemplate,
} from '@/types';

const DEFAULT_EXERCISES_BY_ID = new Map(
  DEFAULT_EXERCISES.map(exercise => [exercise.id, exercise])
);

interface WorkoutHomeScreenProps {
  ongoingWorkout: Workout | null;
  activeProgram: WorkoutProgram | null;
  weeklyStats: WeeklyWorkoutStats;
  suggestedTemplateIndex: number;
  panelBg: string;
  homeBorder: string;
  weekSummaryBg: string;
  ongoingTint: string;
  suggestedTint: string;
  secondaryTextFg: string;
  tertiaryTextFg: string;
  emphasisTextFg: string;
  pageTitleMutedFg: string;
  weekSummaryTitleFg: string;
  ongoingHeadingFg: string;
  ongoingSubFg: string;
  onContinueOngoingWorkout: () => void;
  onDiscardOngoingWorkout: () => void;
  onStartWorkoutFromTemplate: (
    template: WorkoutTemplate,
    templateIndex: number
  ) => void;
  onStartWorkout: () => void;
}

export function WorkoutHomeScreen({
  ongoingWorkout,
  activeProgram,
  weeklyStats,
  suggestedTemplateIndex,
  panelBg,
  homeBorder,
  weekSummaryBg,
  ongoingTint,
  suggestedTint,
  secondaryTextFg,
  tertiaryTextFg,
  emphasisTextFg,
  pageTitleMutedFg,
  weekSummaryTitleFg,
  ongoingHeadingFg,
  ongoingSubFg,
  onContinueOngoingWorkout,
  onDiscardOngoingWorkout,
  onStartWorkoutFromTemplate,
  onStartWorkout,
}: WorkoutHomeScreenProps) {
  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={8}>
        <PageHeading icon={Dumbbell}>Treeni</PageHeading>

        <AIWeeklyCheckIn onCheckInComplete={() => {}} />

        {ongoingWorkout && (
          <Card.Root
            bg={ongoingTint}
            borderColor="orange.300"
            borderWidth={2}
            rounded="xl"
            boxShadow="sm"
          >
            <Card.Header>
              <VStack gap={2} align="center">
                <Badge colorPalette="orange" size="lg" px={3} py={1}>
                  🏋️ KESKENERÄINEN TREENI
                </Badge>
                <Heading size="md" color={ongoingHeadingFg}>
                  Jatka keskeytettyä treeniä
                </Heading>
                <Text fontSize="sm" color={ongoingSubFg}>
                  Aloitettu:{' '}
                  {new Date(ongoingWorkout.date.toDate()).toLocaleDateString(
                    'fi-FI',
                    { timeZone: 'Europe/Helsinki' }
                  )}{' '}
                  {new Date(ongoingWorkout.date.toDate()).toLocaleTimeString(
                    'fi-FI',
                    {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Europe/Helsinki',
                    }
                  )}
                </Text>
              </VStack>
            </Card.Header>
            <Card.Body>
              <VStack gap={4}>
                <HStack gap={4} w="full" justify="center">
                  <Button
                    colorPalette="orange"
                    size="lg"
                    onClick={onContinueOngoingWorkout}
                  >
                    <Play size={20} />
                    Jatka treeniä
                  </Button>
                  <Button
                    variant="outline"
                    colorPalette="gray"
                    size="lg"
                    onClick={onDiscardOngoingWorkout}
                  >
                    Hylkää treeni
                  </Button>
                </HStack>
              </VStack>
            </Card.Body>
          </Card.Root>
        )}

        {activeProgram && activeProgram.templates.length > 0 ? (
          <Card.Root
            opacity={ongoingWorkout ? 0.7 : 1}
            w="full"
            bg={panelBg}
            borderWidth="1px"
            borderColor={homeBorder}
            rounded="xl"
            boxShadow="sm"
          >
            <Card.Header py={{ base: 6, md: 8 }}>
              <VStack gap={4} align="center" maxW="none">
                <Heading
                  size={{ base: 'lg', md: 'xl' }}
                  color={ongoingWorkout ? pageTitleMutedFg : emphasisTextFg}
                  textAlign="center"
                >
                  {ongoingWorkout
                    ? 'Tai aloita uusi treeni ohjelmasta'
                    : 'Valitse treeni ohjelmasta'}
                </Heading>
                <Text
                  fontSize={{ base: 'md', md: 'lg' }}
                  color={secondaryTextFg}
                  textAlign="center"
                >
                  {activeProgram.name}
                </Text>

                <WeeklyStatsPanel
                  activeProgram={activeProgram}
                  weeklyStats={weeklyStats}
                  weekSummaryBg={weekSummaryBg}
                  weekSummaryTitleFg={weekSummaryTitleFg}
                  secondaryTextFg={secondaryTextFg}
                  tertiaryTextFg={tertiaryTextFg}
                />

                {ongoingWorkout && (
                  <Text
                    fontSize="sm"
                    color={ongoingSubFg}
                    fontWeight="medium"
                    textAlign="center"
                  >
                    ⚠️ Huom: Aloittamalla uuden treenin hylkäät keskeneräisen
                  </Text>
                )}
              </VStack>
            </Card.Header>
            <Card.Body>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                {activeProgram.templates.map((template, index) => {
                  const isSuggested =
                    index === suggestedTemplateIndex && !ongoingWorkout;
                  const templateKey = template.id || `template-${index}`;
                  const weekCount =
                    weeklyStats.templateCounts[templateKey] || 0;
                  return (
                    <Card.Root
                      key={template.id}
                      variant="outline"
                      cursor="pointer"
                      borderWidth={isSuggested ? '2px' : '1px'}
                      borderColor={isSuggested ? 'blue.500' : homeBorder}
                      bg={isSuggested ? suggestedTint : panelBg}
                      position="relative"
                      rounded="lg"
                      boxShadow="xs"
                    >
                      {isSuggested && (
                        <Badge
                          colorPalette="blue"
                          position="absolute"
                          top="-10px"
                          left="50%"
                          transform="translateX(-50%)"
                          px={3}
                          py={1}
                          borderRadius="full"
                          fontSize="xs"
                          fontWeight="bold"
                        >
                          👉 Seuraava treeni
                        </Badge>
                      )}
                      <Card.Body pt={isSuggested ? 5 : undefined}>
                        <VStack gap={3} h="full">
                          <VStack gap={1} textAlign="center">
                            <Heading size="sm">{template.name}</Heading>
                            <HStack gap={2}>
                              <Text fontSize="xs" color={tertiaryTextFg}>
                                {template.exercises.length} liikettä
                              </Text>
                              {weekCount > 0 && (
                                <Badge colorPalette="green" size="sm">
                                  ✓ {weekCount}x tällä viikolla
                                </Badge>
                              )}
                            </HStack>
                          </VStack>

                          <VStack gap={1} align="start" w="full" flex="1">
                            {template.exercises.map(exercise => {
                              const exerciseName =
                                DEFAULT_EXERCISES_BY_ID.get(
                                  exercise.exerciseId
                                )?.name || exercise.exerciseId;
                              return (
                                <Text
                                  key={`${template.id}-${exercise.exerciseId}-${exercise.targetSets}x${exercise.targetReps}`}
                                  fontSize="xs"
                                  color={secondaryTextFg}
                                >
                                  {exerciseName} - {exercise.targetSets}x
                                  {exercise.targetReps}
                                </Text>
                              );
                            })}
                          </VStack>

                          <Button
                            colorPalette="blue"
                            size="sm"
                            w="full"
                            onClick={() =>
                              onStartWorkoutFromTemplate(template, index)
                            }
                          >
                            <Play size={16} />
                            Aloita treeni
                          </Button>
                        </VStack>
                      </Card.Body>
                    </Card.Root>
                  );
                })}
              </SimpleGrid>

              <Separator my={6} />

              <VStack gap={3}>
                <Text fontSize="sm" color={secondaryTextFg}>
                  Tai aloita tyhjä treeni
                </Text>
                <Button
                  variant="outline"
                  onClick={onStartWorkout}
                  colorPalette={ongoingWorkout ? 'gray' : 'blue'}
                >
                  <Play size={16} />
                  Aloita tyhjä treeni
                </Button>
                {ongoingWorkout && (
                  <Text fontSize="xs" color={ongoingSubFg} textAlign="center">
                    ⚠️ Hylkää keskeneräinen treeni aloittaaksesi uuden
                  </Text>
                )}
              </VStack>
            </Card.Body>
          </Card.Root>
        ) : (
          <Card.Root
            textAlign="center"
            p={8}
            opacity={ongoingWorkout ? 0.7 : 1}
            bg={panelBg}
            borderWidth="1px"
            borderColor={homeBorder}
            rounded="xl"
            boxShadow="sm"
          >
            <Card.Body>
              <VStack gap={4}>
                <Text
                  fontSize="lg"
                  color={ongoingWorkout ? tertiaryTextFg : secondaryTextFg}
                >
                  {ongoingWorkout
                    ? 'Tai aloita uusi treeni'
                    : 'Ei aktiivista treeniä'}
                </Text>
                <Text fontSize="sm" color={tertiaryTextFg}>
                  {!activeProgram
                    ? ongoingWorkout
                      ? 'Luo treeniohjelma Profiili-välilehdessä tai aloita tyhjä treeni'
                      : 'Luo ensin treeniohjelma Profiili-välilehdessä tai aloita tyhjä treeni'
                    : ongoingWorkout
                      ? 'Aloita uusi treeni (hylkää keskeneräinen)'
                      : 'Aloita uusi treeni napsauttamalla alla olevaa nappia'}
                </Text>
                <Button
                  colorPalette={ongoingWorkout ? 'gray' : 'blue'}
                  size="lg"
                  onClick={onStartWorkout}
                >
                  <Play size={20} />
                  Aloita treeni
                </Button>
                {ongoingWorkout && (
                  <Text fontSize="xs" color={ongoingSubFg} textAlign="center">
                    ⚠️ Hylkää keskeneräinen treeni aloittaaksesi uuden
                  </Text>
                )}
              </VStack>
            </Card.Body>
          </Card.Root>
        )}
      </VStack>
    </Container>
  );
}
