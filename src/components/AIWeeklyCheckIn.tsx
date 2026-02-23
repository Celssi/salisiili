'use client';

import {
  Box,
  Button,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Textarea,
  useDisclosure,
} from '@chakra-ui/react';
import { Slider } from '@/components/ui/slider';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { ProgressRoot, ProgressBar } from '@/components/ui/progress';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect } from 'react';
import {
  MessageCircle,
  TrendingUp,
  Calendar,
  CheckCircle,
  AlertTriangle,
  ThumbsUp,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  checkWeeklyAICheckIn,
  performWeeklyCheckIn,
  extractUserGoalsFromProfile,
  WeeklyCheckInQuestions,
} from '@/lib/aiService';
import { UserGoals } from '@/lib/vertexai';
import { getUser, getActiveWorkoutProgram } from '@/lib/firestore';
import { User, WorkoutProgram } from '@/types';

interface AIWeeklyCheckInProps {
  onCheckInComplete: () => void;
}

export default function AIWeeklyCheckIn({
  onCheckInComplete,
}: AIWeeklyCheckInProps) {
  const { user } = useAuth();
  const [checkInData, setCheckInData] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [, setActiveProgram] = useState<WorkoutProgram | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [recommendations, setRecommendations] = useState<any>(null);

  const [checkInAnswers, setCheckInAnswers] = useState<WeeklyCheckInQuestions>({
    difficultyRating: 5,
    enjoymentRating: 5,
    energyLevel: 5,
    progressSatisfaction: 5,
    challenges: '',
    achievements: '',
    goalsChanged: false,
    newGoals: '',
  });

  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const { open, onOpen, onClose } = useDisclosure();

  const handleClose = () => {
    // Reset wizard state when closing
    setStep(1);
    setRecommendations(null);
    setIsSubmitting(false);
    // Reset form answers to defaults
    setCheckInAnswers({
      difficultyRating: 5,
      enjoymentRating: 5,
      energyLevel: 5,
      progressSatisfaction: 5,
      challenges: '',
      achievements: '',
      goalsChanged: false,
      newGoals: '',
    });
    onClose();
  };

  useEffect(() => {
    checkForWeeklyCheckIn();
  }, [user]);

  const checkForWeeklyCheckIn = async () => {
    if (!user || !user.email) {
      console.log('No user or email available');
      return;
    }

    setIsLoading(true);
    try {
      const [profile, program, checkInStatus] = await Promise.all([
        getUser(user.email),
        getActiveWorkoutProgram(user.email),
        checkWeeklyAICheckIn(user.email),
      ]);

      setUserProfile(profile);
      setActiveProgram(program);
      setCheckInData(checkInStatus);

      // Auto-open the dialog if check-in is due
      if (
        checkInStatus?.weeklyCheckInDue ||
        checkInStatus?.needsWeightAdjustment
      ) {
        onOpen();
      }
    } catch (error) {
      console.error('Error checking weekly check-in:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSliderChange = (
    field: keyof WeeklyCheckInQuestions,
    value: number
  ) => {
    setCheckInAnswers(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTextChange = (
    field: keyof WeeklyCheckInQuestions,
    value: string
  ) => {
    setCheckInAnswers(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleCheckboxChange = (
    field: keyof WeeklyCheckInQuestions,
    value: boolean
  ) => {
    setCheckInAnswers(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const submitCheckIn = async () => {
    if (!user || !userProfile || !user.email) return;

    setIsSubmitting(true);
    try {
      const userGoals = extractUserGoalsFromProfile(userProfile);
      // Ensure we have all required fields with defaults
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
        setRecommendations(result.recommendations);
        setStep(4); // Move to recommendations step

        notificationService.checkInComplete();
      } else {
        notificationService.checkInError(result.error);
      }
    } catch (error) {
      console.error('Error submitting check-in:', error);
      notificationService.aiError();
    } finally {
      setIsSubmitting(false);
    }
  };

  const completeCheckIn = () => {
    handleClose(); // Use the new reset function
    onCheckInComplete();

    notificationService.checkInApplied();
  };

  const renderStep1 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 1: Perustila
        </Heading>
        <Text color="gray.600" mb={6}>
          Kerro miltä harjoittelu on tuntunut viimeisen viikon aikana.
        </Text>
      </Box>

      <VStack gap={6}>
        {/* Difficulty Rating */}
        <Field label="Kuinka vaikealta harjoittelu on tuntunut? (1-10)">
          <VStack gap={4} w="100%">
            <HStack
              justify="space-between"
              width="100%"
              px={0}
              fontSize="sm"
              color="gray.600"
            >
              <Text>Helppo (1)</Text>
              <Text>Vaikea (10)</Text>
            </HStack>
            <Box px={0} width="100%">
              <Slider
                value={[checkInAnswers.difficultyRating]}
                onValueChange={({ value }) =>
                  handleSliderChange('difficultyRating', value[0])
                }
                min={1}
                max={10}
                step={1}
                colorPalette="red"
              />
            </Box>
            <Text
              textAlign="center"
              fontSize="sm"
              color="gray.500"
              fontWeight="medium"
            >
              Valittu: {checkInAnswers.difficultyRating}
            </Text>
          </VStack>
        </Field>

        {/* Enjoyment Rating */}
        <Field label="Kuinka nautinnollista harjoittelu on ollut? (1-10)">
          <VStack gap={4} w="100%">
            <HStack
              justify="space-between"
              width="100%"
              px={0}
              fontSize="sm"
              color="gray.600"
            >
              <Text>Tylsää (1)</Text>
              <Text>Kivaa (10)</Text>
            </HStack>
            <Box px={0} width="100%">
              <Slider
                value={[checkInAnswers.enjoymentRating]}
                onValueChange={({ value }) =>
                  handleSliderChange('enjoymentRating', value[0])
                }
                min={1}
                max={10}
                step={1}
                colorPalette="green"
              />
            </Box>
            <Text
              textAlign="center"
              fontSize="sm"
              color="gray.500"
              fontWeight="medium"
            >
              Valittu: {checkInAnswers.enjoymentRating}
            </Text>
          </VStack>
        </Field>
      </VStack>
    </VStack>
  );

  const renderStep2 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 2: Energia ja edistyminen
        </Heading>
        <Text color="gray.600" mb={6}>
          Arvioi energiatasoasi ja tyytyväisyyttäsi edistymiseesi.
        </Text>
      </Box>

      <VStack gap={6}>
        {/* Energy Level */}
        <Field label="Millainen energiataso sinulla on ollut? (1-10)">
          <VStack gap={4} w="100%">
            <HStack
              justify="space-between"
              width="100%"
              px={0}
              fontSize="sm"
              color="gray.600"
            >
              <Text>Väsynyt (1)</Text>
              <Text>Energinen (10)</Text>
            </HStack>
            <Box px={0} width="100%">
              <Slider
                value={[checkInAnswers.energyLevel]}
                onValueChange={({ value }) =>
                  handleSliderChange('energyLevel', value[0])
                }
                min={1}
                max={10}
                step={1}
                colorPalette="orange"
              />
            </Box>
            <Text
              textAlign="center"
              fontSize="sm"
              color="gray.500"
              fontWeight="medium"
            >
              Valittu: {checkInAnswers.energyLevel}
            </Text>
          </VStack>
        </Field>

        {/* Progress Satisfaction */}
        <Field label="Kuinka tyytyväinen olet edistymiseesi? (1-10)">
          <VStack gap={4} w="100%">
            <HStack
              justify="space-between"
              width="100%"
              px={0}
              fontSize="sm"
              color="gray.600"
            >
              <Text>Tyytymätön (1)</Text>
              <Text>Tyytyväinen (10)</Text>
            </HStack>
            <Box px={0} width="100%">
              <Slider
                value={[checkInAnswers.progressSatisfaction]}
                onValueChange={({ value }) =>
                  handleSliderChange('progressSatisfaction', value[0])
                }
                min={1}
                max={10}
                step={1}
                colorPalette="blue"
              />
            </Box>
            <Text
              textAlign="center"
              fontSize="sm"
              color="gray.500"
              fontWeight="medium"
            >
              Valittu: {checkInAnswers.progressSatisfaction}
            </Text>
          </VStack>
        </Field>
      </VStack>
    </VStack>
  );

  const renderStep3 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Vaihe 3: Palaute ja tavoitteet
        </Heading>
        <Text color="gray.600" mb={6}>
          Kerro kokemuksistasi ja mahdollisista tavoitemuutoksista.
        </Text>
      </Box>

      <VStack gap={6}>
        <Field label="Mitä haasteita olet kohdannut? (Valinnainen)">
          <Textarea
            placeholder="Esim. kiire, väsymys, tekniikat..."
            value={checkInAnswers.challenges}
            onChange={e => handleTextChange('challenges', e.target.value)}
          />
        </Field>

        <Field label="Mitä onnistumisia haluat jakaa? (Valinnainen)">
          <Textarea
            placeholder="Esim. uudet ennätykset, parantunut tekniikka..."
            value={checkInAnswers.achievements}
            onChange={e => handleTextChange('achievements', e.target.value)}
          />
        </Field>

        <Box>
          <Checkbox
            checked={checkInAnswers.goalsChanged}
            onCheckedChange={details =>
              handleCheckboxChange('goalsChanged', Boolean(details.checked))
            }
          >
            Tavoitteeni ovat muuttuneet
          </Checkbox>
        </Box>

        {checkInAnswers.goalsChanged && (
          <Field label="Kerro uusista tavoitteistasi">
            <Textarea
              placeholder="Mitä uusia tavoitteita sinulla on?"
              value={checkInAnswers.newGoals}
              onChange={e => handleTextChange('newGoals', e.target.value)}
            />
          </Field>
        )}
      </VStack>
    </VStack>
  );

  const renderStep4 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          AI:n suositukset
        </Heading>
        <Text color="gray.600" mb={4}>
          Vaihe 4: Analyysin perusteella seuraavat muutokset tehdään ohjelmaasi:
        </Text>
      </Box>

      {recommendations && (
        <VStack gap={4} align="stretch">
          <Alert status="info" title="Info">
            <Text>
              {recommendations.recommendations?.motivationalMessage ||
                'Hyvää työtä! Jatka samaan malliin.'}
            </Text>
          </Alert>

          {recommendations.recommendations?.weightAdjustments?.length > 0 && (
            <Card.Root>
              <Card.Header>
                <HStack>
                  <TrendingUp size={20} />
                  <Heading size="sm">Painojen säädöt</Heading>
                </HStack>
              </Card.Header>
              <Card.Body>
                <VStack gap={2} align="stretch">
                  {recommendations.recommendations.weightAdjustments.map(
                    (adj: any, index: number) => (
                      <Box key={index}>
                        <HStack>
                          <CheckCircle size={16} color="green" />
                          <Text>
                            {adj.exerciseId}: {adj.currentWeight}kg →{' '}
                            {adj.recommendedWeight}kg
                          </Text>
                        </HStack>
                        <Text fontSize="sm" color="gray.600" ml={6}>
                          {adj.reason}
                        </Text>
                      </Box>
                    )
                  )}
                </VStack>
              </Card.Body>
            </Card.Root>
          )}

          {recommendations.recommendations?.setRepAdjustments?.length > 0 && (
            <Card.Root>
              <Card.Header>
                <HStack>
                  <AlertTriangle size={20} />
                  <Heading size="sm">Sarja- ja toistomäärät</Heading>
                </HStack>
              </Card.Header>
              <Card.Body>
                <VStack gap={2} align="stretch">
                  {recommendations.recommendations.setRepAdjustments.map(
                    (adj: any, index: number) => (
                      <Box key={index}>
                        <HStack>
                          <CheckCircle size={16} color="blue" />
                          <Text>
                            {adj.exerciseId}: {adj.currentSets}×
                            {adj.currentReps} → {adj.recommendedSets}×
                            {adj.recommendedReps}
                          </Text>
                        </HStack>
                        <Text fontSize="sm" color="gray.600" ml={6}>
                          {adj.reason}
                        </Text>
                      </Box>
                    )
                  )}
                </VStack>
              </Card.Body>
            </Card.Root>
          )}

          {recommendations.recommendations?.exerciseChanges?.length > 0 && (
            <Card.Root>
              <Card.Header>
                <HStack>
                  <Calendar size={20} />
                  <Heading size="sm">Liike-muutokset</Heading>
                </HStack>
              </Card.Header>
              <Card.Body>
                <VStack gap={2} align="stretch">
                  {recommendations.recommendations.exerciseChanges.map(
                    (change: any, index: number) => (
                      <Box key={index}>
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
                        <Text fontSize="sm" color="gray.600" ml={6}>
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
                <Heading size="sm">Seuraavan viikon fokus</Heading>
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
      )}
    </VStack>
  );

  // Don't show if no check-in is needed
  if (!checkInData?.weeklyCheckInDue && !checkInData?.needsWeightAdjustment) {
    return null;
  }

  return (
    <>
      <Card.Root borderColor="blue.300" borderWidth={2}>
        <Card.Header>
          <HStack>
            <MessageCircle size={24} color="#3182CE" />
            <Heading size="md">Viikottainen AI-tarkistus</Heading>
          </HStack>
        </Card.Header>
        <Card.Body>
          <VStack gap={4}>
            <Text color="gray.600">
              {checkInData?.weeklyCheckInDue
                ? 'Aika viikkotarkistukseen! Kerro kuinka harjoittelu on sujunut.'
                : checkInData?.needsWeightAdjustment
                  ? `Olet ollut ${checkInData.inactivityDays} päivää ilman harjoittelua. Haluatko säätää painoja?`
                  : 'AI haluaa tarkistaa harjoitusohjelmaasi.'}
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
        onOpenChange={({ open }) => !open && handleClose()}
        size="xl"
      >
        <DialogContent maxW="2xl" w={{ base: '95vw', md: '80vw' }}>
          <DialogHeader>
            <DialogTitle>
              <HStack>
                <MessageCircle size={24} />
                <Text>AI Viikkotarkistus</Text>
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
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
                {step === 4 && renderStep4()}
              </Box>
            </VStack>
          </DialogBody>
          <DialogFooter mt={4}>
            <HStack gap={3}>
              {step > 1 && step < 4 && (
                <Button
                  variant="ghost"
                  onClick={() => setStep(step - 1)}
                  disabled={isSubmitting}
                >
                  Takaisin
                </Button>
              )}

              {step < 3 ? (
                <Button colorPalette="blue" onClick={() => setStep(step + 1)}>
                  Seuraava
                </Button>
              ) : step === 3 ? (
                <Button
                  colorPalette="blue"
                  onClick={submitCheckIn}
                  loading={isSubmitting}
                  loadingText="Analysoidaan..."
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
