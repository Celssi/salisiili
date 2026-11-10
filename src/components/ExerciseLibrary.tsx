'use client';

import {
  Box,
  chakra,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  Badge,
  Input,
  useDisclosure,
  Button,
  Icon,
  Flex,
} from '@chakra-ui/react';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { InputGroup } from '@/components/ui/input-group';
import { Separator } from '@chakra-ui/react';
import { useState, useMemo, useEffect, useReducer } from 'react';
import {
  Search,
  Play,
  Dumbbell,
  Target,
  Zap,
  Weight,
  Activity,
  Library,
} from 'lucide-react';
import { DEFAULT_EXERCISES, Exercise, translateMuscleGroup } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  getUserExerciseStats,
  getExerciseProgressHistory,
} from '@/lib/firestore';
import { Timestamp } from 'firebase/firestore';
import { ExerciseVideoEmbed } from '@/components/ExerciseVideoEmbed';
import { hasPlayableExerciseVideo } from '@/lib/youtube';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { exercisesLabel } from '@/lib/finnishPlural';

const MuscleGroupFilterSelect = chakra('select', {
  base: {
    width: '100%',
    py: 2,
    px: 3,
    pe: 12,
    textStyle: 'sm',
    borderRadius: 'l2',
    borderWidth: '1px',
    borderColor: 'border',
    bg: 'bg.panel',
    color: 'fg',
    appearance: 'none',
    cursor: 'pointer',
  },
});

// Color palette for muscle group badges
const getMuscleGroupColor = (muscleGroup: string): string => {
  const colorMap: { [key: string]: string } = {
    chest: 'red',
    back: 'green',
    shoulders: 'orange',
    biceps: 'purple',
    triceps: 'indigo',
    glutes: 'pink',
    quads: 'blue',
    hamstrings: 'teal',
    calves: 'cyan',
    abs: 'yellow',
    obliques: 'orange',
    cardio: 'red',
  };

  return colorMap[muscleGroup] || 'gray';
};

// Equipment icon mapping
const getEquipmentIcon = (equipment: string | undefined) => {
  if (!equipment) return Target;

  switch (equipment) {
    case 'käsipainot':
      return Dumbbell;
    case 'tanko':
      return Weight;
    case 'talja':
      return Activity;
    case 'laite':
      return Zap;
    case 'Smith-laite':
      return Weight;
    case 'penkki':
      return Target;
    default:
      return Target;
  }
};

// Capitalize equipment name
const capitalizeEquipment = (equipment: string | undefined): string => {
  if (!equipment) return '';
  return equipment.charAt(0).toUpperCase() + equipment.slice(1);
};

interface ExerciseStatsState {
  exerciseStats: { lastWeight: number; maxWeight: number } | null;
  exerciseProgress: { date: Timestamp; maxWeight: number }[];
}

type ExerciseStatsAction =
  | { type: 'RESET' }
  | {
      type: 'LOAD_SUCCESS';
      stats: { lastWeight: number; maxWeight: number } | null;
      progress: { date: Timestamp; maxWeight: number }[];
    };

const initialExerciseStatsState: ExerciseStatsState = {
  exerciseStats: null,
  exerciseProgress: [],
};

function exerciseStatsReducer(
  state: ExerciseStatsState,
  action: ExerciseStatsAction
): ExerciseStatsState {
  switch (action.type) {
    case 'RESET':
      return initialExerciseStatsState;
    case 'LOAD_SUCCESS':
      return {
        exerciseStats: action.stats,
        exerciseProgress: action.progress,
      };
    default:
      return state;
  }
}

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  isOpen: boolean;
  onClose: () => void;
}

function ExerciseDetailModal({
  exercise,
  isOpen,
  onClose,
}: ExerciseDetailModalProps) {
  const { user } = useAuth();
  const [{ exerciseStats, exerciseProgress }, dispatchStats] = useReducer(
    exerciseStatsReducer,
    initialExerciseStatsState
  );
  const bodyText = useColorModeValue('gray.700', 'gray.200');
  const metaText = useColorModeValue('gray.600', 'gray.300');
  const subtleText = useColorModeValue('gray.600', 'gray.400');

  useEffect(() => {
    if (!isOpen || !exercise) {
      dispatchStats({ type: 'RESET' });
      return;
    }

    if (
      !user?.email ||
      exercise.equipment === 'kehonpaino' ||
      exercise.equipment === 'ei välineitä'
    ) {
      dispatchStats({ type: 'RESET' });
      return;
    }

    let cancelled = false;
    Promise.all([
      getUserExerciseStats(user.email, exercise.id),
      getExerciseProgressHistory(user.email, exercise.id, 10),
    ])
      .then(([stats, progress]) => {
        if (!cancelled) {
          dispatchStats({
            type: 'LOAD_SUCCESS',
            stats: stats
              ? { lastWeight: stats.lastWeight, maxWeight: stats.maxWeight }
              : null,
            progress: progress || [],
          });
        }
      })
      .catch(err => console.error('Error fetching exercise stats:', err));

    return () => {
      cancelled = true;
    };
  }, [isOpen, exercise, user?.email]);

  if (!exercise) return null;

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={({ open }) => !open && onClose()}
      size="xl"
    >
      <DialogContent
        mx={{ base: 4, md: 'auto' }}
        my={{ base: 4, md: 'auto' }}
        marginTop={{ base: 4, md: 'auto' }}
        maxH={{ base: 'calc(100vh - 2rem)', md: 'auto' }}
        position={{ base: 'absolute', md: 'relative' }}
        top={{ base: 0, md: 'auto' }}
      >
        <DialogHeader>
          <DialogTitle>{exercise.name}</DialogTitle>
          <DialogCloseTrigger />
        </DialogHeader>
        <DialogBody>
          <VStack gap={4} align="stretch">
            <ExerciseVideoEmbed
              videoUrl={exercise.videoUrl}
              title={exercise.name}
            />

            {/* Exercise Details */}
            <VStack gap={3} align="stretch">
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Lihasryhmät:
                </Text>
                <Flex wrap="wrap" gap={2}>
                  {exercise.muscle_groups.map(muscle => {
                    const translatedMuscle = translateMuscleGroup(muscle);
                    return (
                      <Badge
                        key={muscle}
                        colorPalette={getMuscleGroupColor(muscle)}
                        variant="subtle"
                      >
                        {translatedMuscle.charAt(0).toUpperCase() +
                          translatedMuscle.slice(1)}
                      </Badge>
                    );
                  })}
                </Flex>
              </Box>

              {exercise.equipment && (
                <Box>
                  <Text fontWeight="semibold" mb={2}>
                    Välineet:
                  </Text>
                  <Badge colorPalette="green" variant="subtle">
                    {capitalizeEquipment(exercise.equipment)}
                  </Badge>
                </Box>
              )}

              {exercise.instructions && (
                <Box>
                  <Text fontWeight="semibold" mb={2}>
                    Ohjeet:
                  </Text>
                  <Text color={bodyText}>{exercise.instructions}</Text>
                </Box>
              )}

              {exercise.equipment !== 'kehonpaino' &&
                exercise.equipment !== 'ei välineitä' && (
                  <Box>
                    <Text fontWeight="semibold" mb={2}>
                      Painohistoria:
                    </Text>
                    {exerciseStats ? (
                      <VStack gap={2} align="stretch">
                        <HStack gap={4}>
                          <Text fontSize="sm" color={metaText}>
                            Viimeisin paino: {exerciseStats.lastWeight} kg
                          </Text>
                          <Text fontSize="sm" color={metaText}>
                            Enimmäispaino: {exerciseStats.maxWeight} kg
                          </Text>
                        </HStack>
                        {exerciseProgress.length > 0 && (
                          <Box>
                            <Text fontSize="xs" color={subtleText} mb={1}>
                              Viimeisimmät treenit:
                            </Text>
                            <VStack gap={1} align="stretch">
                              {exerciseProgress.map(p => (
                                <HStack
                                  key={`${p.date?.toMillis?.() ?? p.date?.seconds}-${p.maxWeight}`}
                                  justify="space-between"
                                  fontSize="sm"
                                >
                                  <Text>
                                    {p.date?.toDate?.()
                                      ? new Date(
                                          p.date.toDate()
                                        ).toLocaleDateString('fi-FI', {
                                          timeZone: 'Europe/Helsinki',
                                        })
                                      : '-'}
                                  </Text>
                                  <Text fontWeight="medium">
                                    {p.maxWeight} kg
                                  </Text>
                                </HStack>
                              ))}
                            </VStack>
                          </Box>
                        )}
                      </VStack>
                    ) : (
                      <Text fontSize="sm" color={subtleText}>
                        Ei painohistoriaa
                      </Text>
                    )}
                  </Box>
                )}
            </VStack>
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button onClick={onClose}>Sulje</Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}

interface ExerciseCardProps {
  exercise: Exercise;
  onClick: () => void;
}

function ExerciseCard({ exercise, onClick }: ExerciseCardProps) {
  const cardBg = useColorModeValue('white', 'bg.panel');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');
  const secondaryText = useColorModeValue('gray.600', 'gray.300');

  return (
    <Card.Root
      bg={cardBg}
      cursor="pointer"
      position="relative"
      transition="all 0.2s"
      css={{
        '&:has(.exercise-card-open:focus-visible)': {
          outline: '3px solid var(--chakra-colors-blue-focus-ring)',
          outlineOffset: '2px',
        },
      }}
      _hover={{
        bg: hoverBg,
        shadow: 'sm',
      }}
      variant="outline"
    >
      <Card.Body py={3} px={4}>
        <Flex align="center" justify="space-between" gap={4}>
          {/* Exercise info */}
          <Box flex={1}>
            <Flex align="center" justify="space-between" mb={2}>
              <Heading as="h2" size="sm" flex={1} mr={2}>
                {/* Stretched button: the whole card opens the instructions. */}
                <chakra.button
                  type="button"
                  className="exercise-card-open"
                  onClick={onClick}
                  aria-haspopup="dialog"
                  textAlign="left"
                  cursor="pointer"
                  outline="none"
                  _after={{
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'inherit',
                  }}
                >
                  {exercise.name}
                </chakra.button>
              </Heading>
              <Flex align="center" gap={2}>
                {exercise.equipment && (
                  <Text
                    fontSize="xs"
                    color={secondaryText}
                    display={{ base: 'none', md: 'block' }}
                  >
                    <Icon
                      as={getEquipmentIcon(exercise.equipment)}
                      boxSize={3}
                      mr={1}
                    />
                    {capitalizeEquipment(exercise.equipment)}
                  </Text>
                )}
                {hasPlayableExerciseVideo(exercise.videoUrl) && (
                  <Icon as={Play} color="blue.500" boxSize={4} />
                )}
              </Flex>
            </Flex>

            <Flex wrap="wrap" gap={1} align="center">
              {exercise.muscle_groups.map(muscle => {
                const translatedMuscle = translateMuscleGroup(muscle);
                return (
                  <Badge
                    key={muscle}
                    size="sm"
                    colorPalette={getMuscleGroupColor(muscle)}
                    variant="subtle"
                  >
                    {translatedMuscle.charAt(0).toUpperCase() +
                      translatedMuscle.slice(1)}
                  </Badge>
                );
              })}
            </Flex>

            {/* Show equipment on mobile */}
            {exercise.equipment && (
              <Text
                fontSize="xs"
                color={secondaryText}
                mt={1}
                display={{ base: 'block', md: 'none' }}
              >
                <Icon
                  as={getEquipmentIcon(exercise.equipment)}
                  boxSize={3}
                  mr={1}
                />
                {capitalizeEquipment(exercise.equipment)}
              </Text>
            )}
          </Box>
        </Flex>
      </Card.Body>
    </Card.Root>
  );
}

export default function ExerciseLibrary() {
  const descColor = useColorModeValue('gray.600', 'gray.300');
  const countColor = useColorModeValue('gray.600', 'gray.300');
  const emptyColor = useColorModeValue('gray.600', 'gray.400');
  const selectChevron = useColorModeValue(
    `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
    `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null
  );
  const { open: isOpen, onOpen, onClose } = useDisclosure();

  // Get unique muscle groups for filter
  const muscleGroups = useMemo(() => {
    const groups = new Set<string>();
    DEFAULT_EXERCISES.forEach(exercise => {
      exercise.muscle_groups.forEach(group => groups.add(group));
    });
    return Array.from(groups).sort();
  }, []);

  // Filter exercises based on search and muscle group
  const filteredExercises = useMemo(() => {
    return DEFAULT_EXERCISES.filter(exercise => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        exercise.name.toLowerCase().includes(searchLower) ||
        exercise.muscle_groups.some(group =>
          translateMuscleGroup(group).toLowerCase().includes(searchLower)
        ) ||
        (exercise.equipment &&
          exercise.equipment.toLowerCase().includes(searchLower)) ||
        (exercise.instructions &&
          exercise.instructions.toLowerCase().includes(searchLower));

      const matchesMuscleGroup =
        !selectedMuscleGroup ||
        exercise.muscle_groups.includes(selectedMuscleGroup);

      return matchesSearch && matchesMuscleGroup;
    }).sort((a, b) => a.name.localeCompare(b.name, 'fi'));
  }, [searchTerm, selectedMuscleGroup]);

  const handleExerciseClick = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    onOpen();
  };

  const handleModalClose = () => {
    onClose();
    setSelectedExercise(null);
  };

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={6} align="stretch">
        {/* Header */}
        <Box>
          <PageHeading icon={Library} mb={2}>
            Liikekirjasto
          </PageHeading>
          <Text color={descColor}>
            Selaa kaikkia liikkeitä ja katso suoritusohjeet
          </Text>
        </Box>

        {/* Search and Filter */}
        <VStack gap={4} align="stretch">
          <InputGroup
            startElement={<Icon as={Search} color="fg.muted" boxSize={4} />}
            startElementProps={{ ps: 3.5 }}
          >
            <Input
              variant="subtle"
              placeholder="Etsi nimellä, lihasryhmällä tai välineellä…"
              aria-label="Etsi liikettä"
              ps={10}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              color="fg"
              _placeholder={{ color: 'fg.muted' }}
            />
          </InputGroup>

          <MuscleGroupFilterSelect
            aria-label="Lihasryhmä"
            minH="44px"
            value={selectedMuscleGroup}
            onChange={e => setSelectedMuscleGroup(e.target.value)}
            css={{
              backgroundImage: selectChevron,
              backgroundPosition: 'right 12px center',
              backgroundRepeat: 'no-repeat',
              backgroundSize: '16px',
            }}
          >
            <option value="">Kaikki lihasryhmät</option>
            {muscleGroups.map(group => {
              const translatedGroup = translateMuscleGroup(group);
              return (
                <option key={group} value={group}>
                  {translatedGroup.charAt(0).toUpperCase() +
                    translatedGroup.slice(1)}
                </option>
              );
            })}
          </MuscleGroupFilterSelect>
        </VStack>

        <Separator />

        {/* Exercise List */}
        <Box>
          <Flex justify="space-between" align="center" mb={4}>
            <Text color={countColor}>
              {exercisesLabel(filteredExercises.length)} löytyi
              {(searchTerm || selectedMuscleGroup) && (
                <Text as="span" color="blue.700" ml={1}>
                  ({DEFAULT_EXERCISES.length} yhteensä)
                </Text>
              )}
            </Text>
            {(searchTerm || selectedMuscleGroup) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedMuscleGroup('');
                }}
              >
                Tyhjennä suodattimet
              </Button>
            )}
          </Flex>

          <VStack gap={2} align="stretch">
            {filteredExercises.map(exercise => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                onClick={() => handleExerciseClick(exercise)}
              />
            ))}
          </VStack>

          {filteredExercises.length === 0 && (
            <Flex
              direction="column"
              align="center"
              justify="center"
              py={12}
              color={emptyColor}
            >
              <Icon as={Search} boxSize={12} mb={4} />
              <Text fontSize="lg" fontWeight="medium">
                Ei liikkeitä löytynyt
              </Text>
              <Text>Kokeile eri hakusanoja tai poista suodattimet</Text>
            </Flex>
          )}
        </Box>
      </VStack>

      {/* Exercise Detail Modal */}
      <ExerciseDetailModal
        exercise={selectedExercise}
        isOpen={isOpen}
        onClose={handleModalClose}
      />
    </Container>
  );
}
