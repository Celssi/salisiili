'use client';

import {
  Box,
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
  AspectRatio,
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
import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Play,
  Dumbbell,
  Target,
  Zap,
  Weight,
  Activity,
} from 'lucide-react';
import { DEFAULT_EXERCISES, Exercise, translateMuscleGroup } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  getUserExerciseStats,
  getExerciseProgressHistory,
} from '@/lib/firestore';
import { Timestamp } from 'firebase/firestore';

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

// Helper function to extract YouTube video ID from URL
const getYouTubeVideoId = (url: string): string | null => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

// Helper function to check if URL is a YouTube URL
const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};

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
  const [exerciseStats, setExerciseStats] = useState<{
    lastWeight: number;
    maxWeight: number;
  } | null>(null);
  const [exerciseProgress, setExerciseProgress] = useState<
    { date: Timestamp; maxWeight: number }[]
  >([]);

  useEffect(() => {
    if (
      isOpen &&
      exercise &&
      user?.email &&
      exercise.equipment !== 'kehonpaino' &&
      exercise.equipment !== 'ei välineitä'
    ) {
      let cancelled = false;
      setExerciseStats(null);
      setExerciseProgress([]);
      Promise.all([
        getUserExerciseStats(user.email, exercise.id),
        getExerciseProgressHistory(user.email, exercise.id, 10),
      ])
        .then(([stats, progress]) => {
          if (!cancelled) {
            setExerciseStats(
              stats
                ? { lastWeight: stats.lastWeight, maxWeight: stats.maxWeight }
                : null
            );
            setExerciseProgress(progress || []);
          }
        })
        .catch(err => console.error('Error fetching exercise stats:', err));
      return () => {
        cancelled = true;
      };
    } else if (!isOpen) {
      setExerciseStats(null);
      setExerciseProgress([]);
    }
  }, [isOpen, exercise?.id, exercise?.equipment, user?.email]);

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
            {/* Video Player */}
            <AspectRatio ratio={16 / 9}>
              <Box bg="gray.100" borderRadius="md" position="relative">
                {exercise.videoUrl ? (
                  isYouTubeUrl(exercise.videoUrl) ? (
                    // YouTube embed
                    <iframe
                      src={`https://www.youtube.com/embed/${getYouTubeVideoId(exercise.videoUrl)}`}
                      title={exercise.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: '6px',
                        border: 'none',
                      }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    // Direct video file
                    <video
                      src={exercise.videoUrl}
                      controls
                      style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: '6px',
                      }}
                    >
                      Selaimesi ei tue videotoistoa.
                    </video>
                  )
                ) : (
                  <Flex
                    align="center"
                    justify="center"
                    direction="column"
                    color="gray.500"
                    h="100%"
                  >
                    <Icon as={Play} boxSize={12} mb={2} />
                    <Text>Video tulossa pian</Text>
                  </Flex>
                )}
              </Box>
            </AspectRatio>

            {/* Exercise Details */}
            <VStack gap={3} align="stretch">
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Lihasryhmät:
                </Text>
                <Flex wrap="wrap" gap={2}>
                  {exercise.muscle_groups.map((muscle, index) => {
                    const translatedMuscle = translateMuscleGroup(muscle);
                    return (
                      <Badge
                        key={index}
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
                  <Text color="gray.700">{exercise.instructions}</Text>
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
                          <Text fontSize="sm" color="gray.600">
                            Viimeisin paino: {exerciseStats.lastWeight} kg
                          </Text>
                          <Text fontSize="sm" color="gray.600">
                            Enimmäispaino: {exerciseStats.maxWeight} kg
                          </Text>
                        </HStack>
                        {exerciseProgress.length > 0 && (
                          <Box>
                            <Text fontSize="xs" color="gray.500" mb={1}>
                              Viimeisimmät treenit:
                            </Text>
                            <VStack gap={1} align="stretch">
                              {exerciseProgress.map((p, i) => (
                                <HStack
                                  key={i}
                                  justify="space-between"
                                  fontSize="sm"
                                >
                                  <Text>
                                    {p.date?.toDate?.()
                                      ? new Date(
                                          p.date.toDate()
                                        ).toLocaleDateString('fi-FI')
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
                      <Text fontSize="sm" color="gray.500">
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
  const cardBg = useColorModeValue('white', 'gray.800');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  return (
    <Card.Root
      bg={cardBg}
      cursor="pointer"
      onClick={onClick}
      transition="all 0.2s"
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
              <Heading size="sm" flex={1} mr={2}>
                {exercise.name}
              </Heading>
              <Flex align="center" gap={2}>
                {exercise.equipment && (
                  <Text
                    fontSize="xs"
                    color="gray.500"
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
                {exercise.videoUrl && (
                  <Icon as={Play} color="blue.500" boxSize={4} />
                )}
              </Flex>
            </Flex>

            <Flex wrap="wrap" gap={1} align="center">
              {exercise.muscle_groups.map((muscle, index) => {
                const translatedMuscle = translateMuscleGroup(muscle);
                return (
                  <Badge
                    key={index}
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
                color="gray.500"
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
    <Container maxW="container.xl" py={6}>
      <VStack gap={6} align="stretch">
        {/* Header */}
        <Box>
          <Heading size="lg" mb={2}>
            Liikekirjasto
          </Heading>
          <Text color="gray.600">
            Selaa kaikkia liikkeitä ja katso suoritusohjeet
          </Text>
        </Box>

        {/* Search and Filter */}
        <VStack gap={4} align="stretch">
          <InputGroup
            startElement={<Icon as={Search} color="gray.400" />}
            startOffset="-4px"
          >
            <Input
              placeholder="Etsi liikettä nimellä, lihasryhmällä, välineellä tai ohjeista..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              bg="white"
              _focus={{ bg: 'white' }}
            />
          </InputGroup>

          <select
            value={selectedMuscleGroup}
            onChange={e => setSelectedMuscleGroup(e.target.value)}
            style={{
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
          </select>
        </VStack>

        <Separator />

        {/* Exercise List */}
        <Box>
          <Flex justify="space-between" align="center" mb={4}>
            <Text color="gray.600">
              {filteredExercises.length} liikettä löytyi
              {(searchTerm || selectedMuscleGroup) && (
                <Text as="span" color="blue.600" ml={1}>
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
              color="gray.500"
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
