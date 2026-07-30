'use client';

import { Button, VStack, HStack, Text, Box, Badge } from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { ExerciseVideoEmbed } from '@/components/ExerciseVideoEmbed';
import { Exercise } from '@/types';
import { Timestamp } from 'firebase/firestore';
import { MuscleGroupBadges } from '@/components/workout/MuscleGroupBadges';

interface ExerciseVideoData {
  stats: { lastWeight: number; maxWeight: number } | null;
  progress: { date: Timestamp; maxWeight: number }[];
}

interface ExerciseVideoDialogProps {
  open: boolean;
  onClose: () => void;
  exercise: Exercise | null;
  videoData: ExerciseVideoData;
  secondaryTextFg: string;
  tertiaryTextFg: string;
  emphasisTextFg: string;
}

export function ExerciseVideoDialog({
  open,
  onClose,
  exercise,
  videoData,
  secondaryTextFg,
  tertiaryTextFg,
  emphasisTextFg,
}: ExerciseVideoDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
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
        <DialogHeader>{exercise?.name}</DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <VStack gap={4} align="stretch">
            <ExerciseVideoEmbed
              videoUrl={exercise?.videoUrl}
              title={exercise?.name ?? ''}
            />

            {exercise && (
              <VStack gap={3} align="stretch">
                <Box>
                  <Text fontWeight="semibold" mb={2}>
                    Lihasryhmät:
                  </Text>
                  <MuscleGroupBadges
                    muscleGroups={exercise.muscle_groups}
                    variant="subtle"
                  />
                </Box>

                {exercise.equipment && (
                  <Box>
                    <Text fontWeight="semibold" mb={2}>
                      Välineet:
                    </Text>
                    <Badge colorPalette="green" variant="subtle">
                      {exercise.equipment}
                    </Badge>
                  </Box>
                )}

                {exercise.instructions && (
                  <Box>
                    <Text fontWeight="semibold" mb={2}>
                      Ohjeet:
                    </Text>
                    <Text color={emphasisTextFg}>{exercise.instructions}</Text>
                  </Box>
                )}

                {exercise.equipment !== 'kehonpaino' &&
                  exercise.equipment !== 'ei välineitä' && (
                    <Box>
                      <Text fontWeight="semibold" mb={2}>
                        Painohistoria:
                      </Text>
                      {videoData.stats ? (
                        <VStack gap={2} align="stretch">
                          <HStack gap={4}>
                            <Text fontSize="sm" color={secondaryTextFg}>
                              Viimeisin paino: {videoData.stats.lastWeight} kg
                            </Text>
                            <Text fontSize="sm" color={secondaryTextFg}>
                              Enimmäispaino: {videoData.stats.maxWeight} kg
                            </Text>
                          </HStack>
                          {videoData.progress.length > 0 && (
                            <Box>
                              <Text fontSize="xs" color={tertiaryTextFg} mb={1}>
                                Viimeisimmät treenit:
                              </Text>
                              <VStack gap={1} align="stretch">
                                {videoData.progress.map(p => (
                                  <HStack
                                    key={`${p.date?.toMillis?.() ?? 'unknown'}-${p.maxWeight}`}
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
                        <Text fontSize="sm" color={tertiaryTextFg}>
                          Ei painohistoriaa
                        </Text>
                      )}
                    </Box>
                  )}
              </VStack>
            )}
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button onClick={onClose}>Sulje</Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
