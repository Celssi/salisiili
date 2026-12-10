'use client';

import {
  Button,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  SimpleGrid,
  useDisclosure,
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
import { ProgressRoot, ProgressBar } from '@/components/ui/progress';
import { toaster } from '@/components/ui/toaster-store';
import { useColorModeValue } from '@/components/ui/color-mode';
import { notificationService } from '@/lib/notificationService';
import { BRAND_THEME_COLOR } from '@/lib/brand';
import { useEffect, useReducer, useState } from 'react';
import { Brain, Zap, Target, Calendar, Dumbbell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  createAIWorkoutProgram,
  extractUserGoalsFromProfile,
} from '@/lib/aiService';
import { UserGoals } from '@/lib/vertexai';
import { getUser } from '@/lib/firestore';
import { User } from '@/types';
import {
  WorkoutBuilderStep1,
  WorkoutBuilderStep2,
  WorkoutBuilderStep3,
} from '@/components/ai-workout-builder/WorkoutBuilderSteps';

interface AIWorkoutBuilderProps {
  onProgramCreated: () => void;
}

const DEFAULT_USER_GOALS: UserGoals = {
  fitnessLevel: 'intermediate',
  primaryGoals: ['muscle_gain'],
  availableDays: 3,
  sessionDuration: 60,
  equipmentAccess: ['dumbbells', 'machines', 'cables'],
  injuries: [],
  preferredMuscleGroups: [],
};

interface BuilderState {
  step: number;
  userGoals: UserGoals;
}

type BuilderAction =
  | { type: 'RESET' }
  | { type: 'PREV_STEP' }
  | { type: 'NEXT_STEP' }
  | { type: 'SET_GOALS'; goals: UserGoals }
  | {
      type: 'UPDATE_GOAL';
      field: keyof UserGoals;
      value: UserGoals[keyof UserGoals] | string;
    }
  | { type: 'MERGE_PROFILE'; profile: User };

const initialBuilderState: BuilderState = {
  step: 1,
  userGoals: DEFAULT_USER_GOALS,
};

function builderReducer(
  state: BuilderState,
  action: BuilderAction
): BuilderState {
  switch (action.type) {
    case 'RESET':
      return initialBuilderState;
    case 'PREV_STEP':
      return { ...state, step: Math.max(1, state.step - 1) };
    case 'NEXT_STEP':
      return { ...state, step: Math.min(3, state.step + 1) };
    case 'SET_GOALS':
      return { ...state, userGoals: action.goals };
    case 'UPDATE_GOAL':
      return {
        ...state,
        userGoals: { ...state.userGoals, [action.field]: action.value },
      };
    case 'MERGE_PROFILE': {
      const existingGoals = extractUserGoalsFromProfile(action.profile);
      return {
        ...state,
        userGoals: {
          ...state.userGoals,
          ...existingGoals,
          fitnessLevel:
            action.profile.fitnessLevel || state.userGoals.fitnessLevel,
          primaryGoals:
            action.profile.primaryGoals || state.userGoals.primaryGoals,
          equipmentAccess:
            action.profile.equipmentAccess || state.userGoals.equipmentAccess,
          injuries: action.profile.injuries || state.userGoals.injuries,
          currentWeight: action.profile.currentWeight,
          targetWeight: action.profile.targetWeight,
        },
      };
    }
    default:
      return state;
  }
}

export default function AIWorkoutBuilder({
  onProgramCreated,
}: AIWorkoutBuilderProps) {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const introTextFg = useColorModeValue('gray.600', 'gray.300');
  const [{ step, userGoals }, dispatch] = useReducer(
    builderReducer,
    initialBuilderState
  );

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const { open, onOpen, onClose } = useDisclosure();

  const handleGoalChange = (
    field: keyof UserGoals,
    value: UserGoals[keyof UserGoals] | string
  ) => {
    dispatch({ type: 'UPDATE_GOAL', field, value });
  };

  const generateWorkoutProgram = async () => {
    if (!user) {
      notificationService.authError();
      return;
    }

    setIsGenerating(true);

    try {
      const result = await createAIWorkoutProgram(user.email!, userGoals);

      if (result.success) {
        notificationService.aiProgramCreated();
        onProgramCreated();
        handleCloseModal();
      } else {
        notificationService.aiError(
          result.error || 'Harjoitusohjelman luominen epäonnistui'
        );
      }
    } catch (error) {
      console.error('Error generating workout program:', error);
      notificationService.aiError();
    } finally {
      setIsGenerating(false);
    }
  };

  const loadUserProfile = async () => {
    if (!user) return;

    try {
      const profile = await getUser(user.email!);
      if (profile) {
        dispatch({ type: 'MERGE_PROFILE', profile });
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleOpenModal = () => {
    dispatch({ type: 'RESET' });
    loadUserProfile();
    onOpen();
  };

  const handleCloseModal = () => {
    dispatch({ type: 'RESET' });
    onClose();
  };

  const canProceedFromStep1 =
    !!userGoals.fitnessLevel && !!userGoals.primaryGoals?.length;
  const canProceedFromStep2 = !!userGoals.equipmentAccess?.length;

  return (
    <>
      <Card.Root>
        <Card.Header>
          <HStack>
            <Brain size={24} color={BRAND_THEME_COLOR} />
            <Heading size="md">AI Harjoitusohjelma</Heading>
          </HStack>
        </Card.Header>
        <Card.Body>
          <VStack gap={4}>
            <Text color={introTextFg} textAlign="center" px={2}>
              Anna tekoälyn luoda sinulle henkilökohtainen harjoitusohjelma
              tavoitteidesi perusteella.
            </Text>

            <VStack gap={2}>
              <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4} width="100%">
                <HStack justify="center">
                  <Target size={16} />
                  <Text fontSize="sm">Henkilökohtainen</Text>
                </HStack>
                <HStack justify="center">
                  <Zap size={16} />
                  <Text fontSize="sm">Adaptiivinen</Text>
                </HStack>
                <HStack justify="center">
                  <Calendar size={16} />
                  <Text fontSize="sm">Kehittyvä</Text>
                </HStack>
              </SimpleGrid>
            </VStack>

            <Button
              colorPalette="blue"
              size="lg"
              onClick={handleOpenModal}
              w="100%"
            >
              <Brain size={20} />
              Luo AI-harjoitusohjelma
            </Button>
          </VStack>
        </Card.Body>
      </Card.Root>

      <DialogRoot
        open={open}
        onOpenChange={({ open: isOpen }) => !isOpen && handleCloseModal()}
        size="xl"
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              <HStack>
                <Brain size={24} />
                <Text>Luo AI-harjoitusohjelma</Text>
              </HStack>
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody>
            <VStack gap={6}>
              <ProgressRoot
                value={(step / 3) * 100}
                width="100%"
                colorPalette="blue"
              >
                <ProgressBar />
              </ProgressRoot>

              {step === 1 && (
                <WorkoutBuilderStep1
                  userGoals={userGoals}
                  onGoalChange={handleGoalChange}
                />
              )}
              {step === 2 && (
                <WorkoutBuilderStep2
                  userGoals={userGoals}
                  onGoalChange={handleGoalChange}
                />
              )}
              {step === 3 && <WorkoutBuilderStep3 userGoals={userGoals} />}
            </VStack>
          </DialogBody>
          <DialogFooter>
            <HStack gap={3}>
              {step > 1 && (
                <Button
                  variant="ghost"
                  onClick={() => dispatch({ type: 'PREV_STEP' })}
                  disabled={isGenerating}
                >
                  Takaisin
                </Button>
              )}

              {step < 3 ? (
                <Button
                  colorPalette="blue"
                  onClick={() => dispatch({ type: 'NEXT_STEP' })}
                  disabled={
                    (step === 1 && !canProceedFromStep1) ||
                    (step === 2 && !canProceedFromStep2)
                  }
                >
                  Seuraava
                </Button>
              ) : (
                <Button
                  colorPalette="green"
                  onClick={generateWorkoutProgram}
                  loading={isGenerating}
                  loadingText="Luodaan ohjelmaa..."
                >
                  <Dumbbell size={20} />
                  Luo ohjelma
                </Button>
              )}
            </HStack>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  );
}
