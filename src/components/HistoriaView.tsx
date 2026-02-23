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
  IconButton,
  useDisclosure,
  Button,
} from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useRef } from 'react';
import { History, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUserWorkouts, deleteWorkout } from '@/lib/firestore';
import { Workout, DEFAULT_EXERCISES } from '@/types';
import { format } from 'date-fns';
import { fi } from 'date-fns/locale';

const MAX_WORKOUTS = 100;

export default function HistoriaView() {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const {
    open: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  useEffect(() => {
    if (!user?.email) return;

    const unsubscribe = getUserWorkouts(user.email, allWorkouts => {
      setWorkouts(allWorkouts.slice(0, MAX_WORKOUTS));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.email]);

  const handleDeleteWorkout = (workout: Workout) => {
    setWorkoutToDelete(workout);
    onDeleteOpen();
  };

  const confirmDeleteWorkout = async () => {
    if (!workoutToDelete || !user?.email) return;

    try {
      await deleteWorkout(workoutToDelete.id);
      notificationService.workoutDeleted();
      setWorkoutToDelete(null);
      onDeleteClose();
    } catch (error) {
      console.error('Error deleting workout:', error);
      notificationService.deleteError();
    }
  };

  const getExerciseName = (exerciseId: string): string => {
    const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
    return exercise?.name || exerciseId;
  };

  const toggleExpand = (workoutId: string) => {
    setExpandedWorkoutId(prev =>
      prev === workoutId ? null : workoutId
    );
  };

  return (
    <Container maxW="4xl" py={8}>
      <VStack gap={6} align="stretch">
        <HStack gap={3}>
          <History size={28} color="#3182CE" />
          <Heading size="lg">Historia</Heading>
        </HStack>

        <Text color="gray.600" fontSize="sm">
          Kaikki treenisi aikajärjestyksessä. Uusimmat ensin.
        </Text>

        {loading ? (
          <Text color="gray.500">Ladataan...</Text>
        ) : workouts.length === 0 ? (
          <Card.Root>
            <Card.Body py={12} textAlign="center">
              <History size={48} color="gray.300" style={{ margin: '0 auto 16px' }} />
              <Text color="gray.500">Ei vielä treenejä</Text>
              <Text fontSize="sm" color="gray.400" mt={2}>
                Aloita treenaus Treeni-välilehdeltä
              </Text>
            </Card.Body>
          </Card.Root>
        ) : (
          <VStack gap={3} align="stretch">
            {workouts.map(workout => (
              <Card.Root key={workout.id} variant="outline" size="sm">
                <Card.Body py={3}>
                  <VStack gap={2} align="stretch">
                    <HStack justify="space-between" wrap="wrap" gap={2}>
                      <HStack
                        gap={2}
                        flex={1}
                        cursor="pointer"
                        onClick={() => toggleExpand(workout.id)}
                        minW={0}
                      >
                        <Text fontSize="sm" fontWeight="semibold" lineClamp={1}>
                          {format(workout.date.toDate(), 'EEEE d.M.yyyy', {
                            locale: fi,
                          })}
                        </Text>
                        {workout.date?.toDate && (
                          <Text fontSize="xs" color="gray.500">
                            {format(workout.date.toDate(), 'HH:mm', {
                              locale: fi,
                            })}
                          </Text>
                        )}
                        <Box flexShrink={0}>
                          {expandedWorkoutId === workout.id ? (
                            <ChevronUp size={16} />
                          ) : (
                            <ChevronDown size={16} />
                          )}
                        </Box>
                      </HStack>
                      <HStack gap={2} flexShrink={0}>
                        <Badge
                          colorPalette={
                            workout.completed ? 'green' : 'yellow'
                          }
                          size="sm"
                        >
                          {workout.completed ? 'Valmis' : 'Kesken'}
                        </Badge>
                        <IconButton
                          aria-label="Poista treeni"
                          size="xs"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => handleDeleteWorkout(workout)}
                        >
                          <Trash2 size={12} />
                        </IconButton>
                      </HStack>
                    </HStack>

                    <HStack gap={4} fontSize="xs" color="gray.600">
                      <Text>{workout.exercises.length} liikettä</Text>
                      {workout.duration && (
                        <Text>{workout.duration} min</Text>
                      )}
                      <Text>
                        {workout.exercises.reduce(
                          (total, ex) =>
                            total + ex.sets.filter(set => set.completed).length,
                          0
                        )}{' '}
                        sarjaa
                      </Text>
                    </HStack>

                    {expandedWorkoutId === workout.id && (
                      <Box
                        pt={2}
                        mt={2}
                        borderTopWidth="1px"
                        borderColor="gray.100"
                      >
                        <VStack gap={1} align="stretch">
                          {workout.exercises.map((ex, idx) => (
                            <Text
                              key={idx}
                              fontSize="xs"
                              color="gray.600"
                              lineClamp={1}
                            >
                              • {getExerciseName(ex.exerciseId)}
                            </Text>
                          ))}
                        </VStack>
                      </Box>
                    )}
                  </VStack>
                </Card.Body>
              </Card.Root>
            ))}
          </VStack>
        )}
      </VStack>

      {/* Delete Confirmation Dialog */}
      <DialogRoot
        open={isDeleteOpen}
        onOpenChange={({ open }) => !open && onDeleteClose()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle fontSize="lg" fontWeight="bold">
              Poista treeni
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>

          <DialogBody>
            Haluatko varmasti poistaa tämän treenin? Tätä toimintoa ei voi
            peruuttaa.
            {workoutToDelete && (
              <Text mt={2} fontSize="sm" color="gray.600">
                Treeni: {workoutToDelete.exercises.length} liikettä,{' '}
                {format(workoutToDelete.date.toDate(), 'dd.MM.yyyy HH:mm', {
                  locale: fi,
                })}
              </Text>
            )}
          </DialogBody>

          <DialogFooter>
            <Button ref={cancelRef} variant="ghost" onClick={onDeleteClose}>
              Peruuta
            </Button>
            <Button colorPalette="red" onClick={confirmDeleteWorkout} ml={3}>
              Poista
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Container>
  );
}
