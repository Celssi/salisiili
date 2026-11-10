'use client';

import {
  Box,
  Button,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Badge,
  SimpleGrid,
} from '@chakra-ui/react';
import { Alert } from '@/components/ui/alert';
import { Separator } from '@chakra-ui/react';
import { toaster } from '@/components/ui/toaster-store';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { WorkoutProgram, DEFAULT_EXERCISES } from '@/types';
import {
  getUserWorkoutPrograms,
  getActiveWorkoutProgram,
  setActiveWorkoutProgram,
} from '@/lib/firestore';
import AIWorkoutBuilder from './AIWorkoutBuilder';
import WorkoutTemplateEditor from './WorkoutTemplateEditor';
import { useColorModeValue } from '@/components/ui/color-mode';

interface WorkoutProgramBuilderProps {
  weeklyFrequency: number;
  onProgramChange?: () => void;
}

function getExerciseName(exerciseId: string): string {
  const exercise = DEFAULT_EXERCISES.find(ex => ex.id === exerciseId);
  return exercise?.name || exerciseId;
}

export default function WorkoutProgramBuilder({
  weeklyFrequency,
  onProgramChange,
}: WorkoutProgramBuilderProps) {
  const exerciseLineFg = useColorModeValue('gray.600', 'gray.200');
  const inactiveCardBg = useColorModeValue('white', 'bg.panel');
  const activeCardBg = useColorModeValue('green.50', 'rgba(34, 197, 94, 0.14)');
  const inactiveCardBorder = useColorModeValue('gray.200', 'gray.600');
  const activeCardBorder = useColorModeValue('green.200', 'green.600');
  const { user } = useAuth();
  const [programs, setPrograms] = useState<WorkoutProgram[]>([]);
  const [, setActiveProgram] = useState<WorkoutProgram | null>(null);
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const loadPrograms = useCallback(async () => {
    if (!user?.email) return;

    try {
      const [userPrograms, currentActive] = await Promise.all([
        getUserWorkoutPrograms(user.email),
        getActiveWorkoutProgram(user.email),
      ]);

      setPrograms(userPrograms);
      setActiveProgram(currentActive);
    } catch (error) {
      console.error('Error loading programs:', error);
    }
  }, [user?.email]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadPrograms();
    }, 0);
    return () => clearTimeout(t);
  }, [loadPrograms, weeklyFrequency]);

  const activateProgram = async (program: WorkoutProgram) => {
    if (!user?.email) return;

    try {
      await setActiveWorkoutProgram(user.email, program.id);
      setActiveProgram(program);

      // Reload programs to update the UI immediately
      await loadPrograms();

      onProgramChange?.();

      notificationService.programActivated(program.name);
    } catch (error) {
      console.error('Error activating program:', error);
    }
  };

  const validPrograms = programs.filter(
    p => p.weeklyFrequency === weeklyFrequency
  );

  return (
    <VStack gap={6} align="stretch">
      <VStack gap={3} align="stretch">
        <Heading size="md">Treeniohjelmat ({weeklyFrequency}x/viikko)</Heading>
        <AIWorkoutBuilder onProgramCreated={loadPrograms} />
      </VStack>

      {validPrograms.length === 0 ? (
        <Alert status="info" title="Info">
          <Box>
            <Text fontWeight="medium" mb={1}>
              Ei ohjelmia tälle treenitiheydelle.
            </Text>
            <Text fontSize="sm" lineHeight={1.4}>
              Luo henkilökohtainen AI-ohjelma napsauttamalla &quot;Luo
              AI-ohjelma&quot; -nappia. AI luo sinulle yksilöllisen ohjelman
              tavoitteidesi perusteella.
            </Text>
          </Box>
        </Alert>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          {validPrograms.map(program => (
            <Card.Root
              key={program.id}
              variant="outline"
              borderColor={
                program.isActive ? activeCardBorder : inactiveCardBorder
              }
              bg={program.isActive ? activeCardBg : inactiveCardBg}
            >
              <Card.Header pb={2}>
                <HStack justify="space-between">
                  <VStack align="start" gap={1}>
                    <Heading as="h3" size="sm">
                      {program.name}
                    </Heading>
                    {program.isActive && (
                      <Badge colorPalette="green" size="sm">
                        Aktiivinen
                      </Badge>
                    )}
                  </VStack>
                  <HStack gap={1}>
                    {!program.isActive && (
                      <Button
                        size="xs"
                        colorPalette="green"
                        onClick={() => activateProgram(program)}
                      >
                        Aktivoi
                      </Button>
                    )}
                  </HStack>
                </HStack>
              </Card.Header>
              <Card.Body pt={0}>
                <VStack gap={3} align="stretch">
                  <VStack gap={2} align="stretch">
                    {program.templates.map((template, index) => (
                      <Box key={template.id}>
                        <Text fontSize="sm" fontWeight="semibold" mb={1}>
                          {index + 1}. {template.name}
                        </Text>
                        <VStack gap={1} align="start" pl={2}>
                          {template.exercises.map(exercise => (
                            <Text
                              key={`${template.id}-${exercise.exerciseId}-${exercise.targetSets}x${exercise.targetReps}`}
                              fontSize="xs"
                              color={exerciseLineFg}
                            >
                              {getExerciseName(exercise.exerciseId)} -{' '}
                              {exercise.targetSets}x{exercise.targetReps}
                            </Text>
                          ))}
                        </VStack>
                        {index < program.templates.length - 1 && (
                          <Separator mt={2} />
                        )}
                      </Box>
                    ))}
                  </VStack>

                  {/* Template Editor */}
                  <WorkoutTemplateEditor
                    program={program}
                    onProgramUpdated={loadPrograms}
                    onProgramDeleted={loadPrograms}
                  />
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </SimpleGrid>
      )}
    </VStack>
  );
}
