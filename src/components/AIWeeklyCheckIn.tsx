'use client';

import {
  Box,
  Button,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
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
import { notificationService } from '@/lib/notificationService';
import { BRAND_THEME_COLOR } from '@/lib/brand';
import { useEffect, useReducer } from 'react';
import { useColorModeValue } from '@/components/ui/color-mode';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  performWeeklyCheckIn,
  extractUserGoalsFromProfile,
  WeeklyCheckInQuestions,
} from '@/lib/aiService';
import { UserGoals } from '@/lib/vertexai';
import { getUser, getActiveWorkoutProgram } from '@/lib/firestore';
import { User } from '@/types';
import type { WeeklyCheckInAIResponse } from '@/types/ai';
import {
  CheckInStep1,
  CheckInStep2,
  CheckInStep3,
  CheckInRecommendations,
} from '@/components/ai-weekly-check-in/CheckInWizardSteps';

interface AIWeeklyCheckInProps {
  onCheckInComplete: () => void;
}

const DEFAULT_CHECK_IN_ANSWERS: WeeklyCheckInQuestions = {
  difficultyRating: 5,
  enjoymentRating: 5,
  energyLevel: 5,
  progressSatisfaction: 5,
  challenges: '',
  achievements: '',
  goalsChanged: false,
  newGoals: '',
};

interface CheckInState {
  step: number;
  checkInAnswers: WeeklyCheckInQuestions;
  recommendations: WeeklyCheckInAIResponse | null;
  isSubmitting: boolean;
  userProfile: User | null;
  isLoading: boolean;
}

type CheckInAction =
  | { type: 'RESET' }
  | { type: 'PREV_STEP' }
  | { type: 'NEXT_STEP' }
  | { type: 'SET_RECOMMENDATIONS'; payload: WeeklyCheckInAIResponse | null }
  | {
      type: 'UPDATE_ANSWER';
      field: keyof WeeklyCheckInQuestions;
      value: WeeklyCheckInQuestions[keyof WeeklyCheckInQuestions];
    }
  | { type: 'FETCH_COMPLETE'; profile: User | null; isLoading: boolean }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_END' };

const initialCheckInState: CheckInState = {
  step: 1,
  checkInAnswers: DEFAULT_CHECK_IN_ANSWERS,
  recommendations: null,
  isSubmitting: false,
  userProfile: null,
  isLoading: false,
};

function checkInReducer(
  state: CheckInState,
  action: CheckInAction
): CheckInState {
  switch (action.type) {
    case 'RESET':
      return initialCheckInState;
    case 'PREV_STEP':
      return { ...state, step: Math.max(1, state.step - 1) };
    case 'NEXT_STEP':
      return { ...state, step: Math.min(4, state.step + 1) };
    case 'SET_RECOMMENDATIONS':
      return { ...state, recommendations: action.payload, step: 4 };
    case 'UPDATE_ANSWER':
      return {
        ...state,
        checkInAnswers: {
          ...state.checkInAnswers,
          [action.field]: action.value,
        },
      };
    case 'FETCH_COMPLETE':
      return {
        ...state,
        userProfile: action.profile,
        isLoading: action.isLoading,
      };
    case 'SUBMIT_START':
      return { ...state, isSubmitting: true };
    case 'SUBMIT_END':
      return { ...state, isSubmitting: false };
    default:
      return state;
  }
}

export default function AIWeeklyCheckIn({
  onCheckInComplete,
}: AIWeeklyCheckInProps) {
  const secondaryTextFg = useColorModeValue('gray.600', 'gray.200');
  const tertiaryTextFg = useColorModeValue('gray.600', 'gray.300');
  const { user } = useAuth();
  const [state, dispatch] = useReducer(checkInReducer, initialCheckInState);
  const {
    step,
    checkInAnswers,
    recommendations,
    isSubmitting,
    userProfile,
    isLoading,
  } = state;

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const { open, onOpen, onClose } = useDisclosure();

  const handleClose = () => {
    dispatch({ type: 'RESET' });
    onClose();
  };

  useEffect(() => {
    if (!open || !user?.email) return;

    let cancelled = false;
    dispatch({ type: 'FETCH_COMPLETE', profile: null, isLoading: true });

    Promise.all([getUser(user.email), getActiveWorkoutProgram(user.email)])
      .then(([profile]) => {
        if (!cancelled) {
          dispatch({
            type: 'FETCH_COMPLETE',
            profile,
            isLoading: false,
          });
        }
      })
      .catch(err => {
        console.error('Error fetching profile:', err);
        if (!cancelled) {
          dispatch({ type: 'FETCH_COMPLETE', profile: null, isLoading: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, user?.email]);

  const handleSliderChange = (
    field: keyof WeeklyCheckInQuestions,
    value: number
  ) => {
    dispatch({ type: 'UPDATE_ANSWER', field, value });
  };

  const handleTextChange = (
    field: keyof WeeklyCheckInQuestions,
    value: string
  ) => {
    dispatch({ type: 'UPDATE_ANSWER', field, value });
  };

  const handleCheckboxChange = (
    field: keyof WeeklyCheckInQuestions,
    value: boolean
  ) => {
    dispatch({ type: 'UPDATE_ANSWER', field, value });
  };

  const submitCheckIn = async () => {
    if (!user || !userProfile || !user.email) return;

    dispatch({ type: 'SUBMIT_START' });
    try {
      const userGoals = extractUserGoalsFromProfile(userProfile);
      const completeUserGoals: UserGoals = {
        fitnessLevel: userGoals.fitnessLevel || 'intermediate',
        primaryGoals: userGoals.primaryGoals || ['muscle_gain'],
        availableDays: userGoals.availableDays || 3,
        sessionDuration: userGoals.sessionDuration || 60,
        equipmentAccess: userGoals.equipmentAccess || ['dumbbells', 'machines'],
        injuries: userGoals.injuries || [],
        preferredMuscleGroups: userGoals.preferredMuscleGroups || [],
      };
      const result = await performWeeklyCheckIn(
        user.email,
        completeUserGoals,
        checkInAnswers
      );

      if (result.success) {
        dispatch({
          type: 'SET_RECOMMENDATIONS',
          payload: result.recommendations ?? null,
        });
        notificationService.checkInComplete();
      } else {
        notificationService.checkInError(result.error);
      }
    } catch (error) {
      console.error('Error submitting check-in:', error);
      notificationService.aiError();
    } finally {
      dispatch({ type: 'SUBMIT_END' });
    }
  };

  const completeCheckIn = () => {
    handleClose();
    onCheckInComplete();
    notificationService.checkInApplied();
  };

  const stepProps = {
    answers: checkInAnswers,
    secondaryTextFg,
    tertiaryTextFg,
    onSliderChange: handleSliderChange,
    onTextChange: handleTextChange,
    onCheckboxChange: handleCheckboxChange,
  };

  return (
    <>
      <Card.Root borderColor="blue.300" borderWidth={2}>
        <Card.Header>
          <HStack>
            <MessageCircle size={24} color={BRAND_THEME_COLOR} />
            <Heading size="md">AI-tarkistus</Heading>
          </HStack>
        </Card.Header>
        <Card.Body>
          <VStack gap={4}>
            <Text color={secondaryTextFg}>
              Kerro kuinka harjoittelu on sujunut ja saa AI:n suosituksia
              ohjelmaasi.
            </Text>

            <Button
              colorPalette="blue"
              size="lg"
              onClick={onOpen}
              loading={isLoading}
              w="100%"
            >
              <MessageCircle size={20} />
              Aloita tarkistus
            </Button>
          </VStack>
        </Card.Body>
      </Card.Root>

      <DialogRoot
        open={open}
        onOpenChange={({ open: isOpen }) => !isOpen && handleClose()}
        size="xl"
      >
        <DialogContent maxW="2xl" w={{ base: '95vw', md: '80vw' }}>
          <DialogHeader>
            <DialogTitle>
              <HStack>
                <MessageCircle size={24} />
                <Text>AI-tarkistus</Text>
              </HStack>
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody p={0}>
            <VStack gap={6} w="100%">
              <Box px={4} w="100%">
                <ProgressRoot
                  value={(step / 4) * 100}
                  width="100%"
                  colorPalette="blue"
                >
                  <ProgressBar />
                </ProgressRoot>
              </Box>

              <Box px={4} w="100%">
                {step === 1 && <CheckInStep1 {...stepProps} />}
                {step === 2 && <CheckInStep2 {...stepProps} />}
                {step === 3 && <CheckInStep3 {...stepProps} />}
                {step === 4 && recommendations && (
                  <CheckInRecommendations
                    recommendations={recommendations}
                    secondaryTextFg={secondaryTextFg}
                  />
                )}
              </Box>
            </VStack>
          </DialogBody>
          <DialogFooter mt={4}>
            <HStack gap={3}>
              {step > 1 && step < 4 && (
                <Button
                  variant="ghost"
                  onClick={() => dispatch({ type: 'PREV_STEP' })}
                  disabled={isSubmitting}
                >
                  Takaisin
                </Button>
              )}

              {step < 3 ? (
                <Button
                  colorPalette="blue"
                  onClick={() => dispatch({ type: 'NEXT_STEP' })}
                >
                  Seuraava
                </Button>
              ) : step === 3 ? (
                <Button
                  colorPalette="blue"
                  onClick={submitCheckIn}
                  loading={isSubmitting}
                  loadingText="Analysoidaan..."
                  disabled={!userProfile}
                >
                  Lähetä vastaukset
                </Button>
              ) : (
                <Button colorPalette="green" onClick={completeCheckIn}>
                  Valmis
                </Button>
              )}
            </HStack>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  );
}
