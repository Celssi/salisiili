'use client';

import {
  Box,
  Button,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  Stack,
  Textarea,
  useDisclosure,
  Badge,
  SimpleGrid,
} from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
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
import { ProgressRoot, ProgressBar } from '@/components/ui/progress';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { BRAND_THEME_COLOR } from '@/lib/brand';
import { useState, useEffect } from 'react';
import { Brain, Zap, Target, Calendar, Dumbbell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  createAIWorkoutProgram,
  extractUserGoalsFromProfile,
} from '@/lib/aiService';
import { UserGoals } from '@/lib/vertexai';
import { getUser } from '@/lib/firestore';
import { User } from '@/types';

interface AIWorkoutBuilderProps {
  onProgramCreated: () => void;
}

export default function AIWorkoutBuilder({
  onProgramCreated,
}: AIWorkoutBuilderProps) {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [userGoals, setUserGoals] = useState<UserGoals>({
    fitnessLevel: 'intermediate',
    primaryGoals: ['muscle_gain'],
    availableDays: 3,
    sessionDuration: 60,
    equipmentAccess: ['dumbbells', 'machines', 'cables'],
    injuries: [],
    preferredMuscleGroups: [],
  });
  const [, setUserProfile] = useState<User | null>(null);
  const [step, setStep] = useState(1);
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const { open, onOpen, onClose } = useDisclosure();

  const handleGoalChange = (field: keyof UserGoals, value: any) => {
    setUserGoals(prev => ({
      ...prev,
      [field]: value,
    }));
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
        setUserProfile(profile);
        // Pre-fill form with existing user data
        const existingGoals = extractUserGoalsFromProfile(profile);
        setUserGoals(prev => ({
          ...prev,
          ...existingGoals,
          fitnessLevel: profile.fitnessLevel || prev.fitnessLevel,
          primaryGoals: profile.primaryGoals || prev.primaryGoals,
          equipmentAccess: profile.equipmentAccess || prev.equipmentAccess,
          injuries: profile.injuries || prev.injuries,
          currentWeight: profile.currentWeight,
          targetWeight: profile.targetWeight,
        }));
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleOpenModal = () => {
    setStep(1); // Reset to first step when opening
    loadUserProfile();
    onOpen();
  };

  const handleCloseModal = () => {
    setStep(1); // Reset to first step when closing
    onClose();
  };

  const renderStep1 = () => (
    <VStack gap={6} align="stretch" w="full">
      <Box>
        <Heading size="md" mb={4}>
          Perustiedot
        </Heading>

        <VStack gap={4}>
          <Field label="Kuntotasosi">
            <select
              value={userGoals.fitnessLevel || ''}
              onChange={e => handleGoalChange('fitnessLevel', e.target.value)}
              style={{
                padding: '8px 12px',
                paddingRight: '48px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                width: '100%',
                fontSize: '14px',
                appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
                backgroundPosition: 'right 12px center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: '16px',
              }}
            >
              <option value="">Valitse kuntotaso</option>
              <option value="beginner">Aloittelija</option>
              <option value="intermediate">Keskitaso</option>
              <option value="advanced">Edistynyt</option>
            </select>
          </Field>

          <Field label="Ensisijaiset tavoitteesi">
            <Stack gap={2}>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.primaryGoals?.includes('strength')}
                  onChange={e => {
                    const currentGoals = userGoals.primaryGoals || [];
                    const newGoals = e.target.checked
                      ? [...currentGoals, 'strength']
                      : currentGoals.filter(g => g !== 'strength');
                    handleGoalChange('primaryGoals', newGoals);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Voiman kehittäminen
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.primaryGoals?.includes('muscle_gain')}
                  onChange={e => {
                    const currentGoals = userGoals.primaryGoals || [];
                    const newGoals = e.target.checked
                      ? [...currentGoals, 'muscle_gain']
                      : currentGoals.filter(g => g !== 'muscle_gain');
                    handleGoalChange('primaryGoals', newGoals);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Lihasmassan kasvattaminen
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.primaryGoals?.includes('endurance')}
                  onChange={e => {
                    const currentGoals = userGoals.primaryGoals || [];
                    const newGoals = e.target.checked
                      ? [...currentGoals, 'endurance']
                      : currentGoals.filter(g => g !== 'endurance');
                    handleGoalChange('primaryGoals', newGoals);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Kestävyyden parantaminen
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.primaryGoals?.includes('weight_loss')}
                  onChange={e => {
                    const currentGoals = userGoals.primaryGoals || [];
                    const newGoals = e.target.checked
                      ? [...currentGoals, 'weight_loss']
                      : currentGoals.filter(g => g !== 'weight_loss');
                    handleGoalChange('primaryGoals', newGoals);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Painonpudotus
              </label>
            </Stack>
          </Field>

          <Field label="Harjoituspäivät viikossa">
            <NumberInputRoot
              min={1}
              max={7}
              value={userGoals.availableDays?.toString() || ''}
              onValueChange={({ value }) =>
                handleGoalChange('availableDays', parseInt(value) || 1)
              }
            >
              <NumberInputField />
            </NumberInputRoot>
          </Field>

          <Field label="Harjoitusaika (min)">
            <NumberInputRoot
              min={15}
              max={180}
              step={15}
              value={userGoals.sessionDuration?.toString() || ''}
              onValueChange={({ value }) =>
                handleGoalChange('sessionDuration', parseInt(value) || 15)
              }
            >
              <NumberInputField />
            </NumberInputRoot>
          </Field>
        </VStack>
      </Box>
    </VStack>
  );

  const renderStep2 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Varusteet ja rajoitteet
        </Heading>

        <VStack gap={4}>
          <Field label="Käytettävissä olevat varusteet">
            <SimpleGrid columns={2} gap={2}>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.equipmentAccess?.includes('dumbbells')}
                  onChange={e => {
                    const currentEquipment = userGoals.equipmentAccess || [];
                    const newEquipment = e.target.checked
                      ? [...currentEquipment, 'dumbbells']
                      : currentEquipment.filter(eq => eq !== 'dumbbells');
                    handleGoalChange('equipmentAccess', newEquipment);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Käsipainot
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.equipmentAccess?.includes('barbells')}
                  onChange={e => {
                    const currentEquipment = userGoals.equipmentAccess || [];
                    const newEquipment = e.target.checked
                      ? [...currentEquipment, 'barbells']
                      : currentEquipment.filter(eq => eq !== 'barbells');
                    handleGoalChange('equipmentAccess', newEquipment);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Tangot
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.equipmentAccess?.includes('machines')}
                  onChange={e => {
                    const currentEquipment = userGoals.equipmentAccess || [];
                    const newEquipment = e.target.checked
                      ? [...currentEquipment, 'machines']
                      : currentEquipment.filter(eq => eq !== 'machines');
                    handleGoalChange('equipmentAccess', newEquipment);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Laitteet
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.equipmentAccess?.includes('cables')}
                  onChange={e => {
                    const currentEquipment = userGoals.equipmentAccess || [];
                    const newEquipment = e.target.checked
                      ? [...currentEquipment, 'cables']
                      : currentEquipment.filter(eq => eq !== 'cables');
                    handleGoalChange('equipmentAccess', newEquipment);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Taljat
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={userGoals.equipmentAccess?.includes('bodyweight')}
                  onChange={e => {
                    const currentEquipment = userGoals.equipmentAccess || [];
                    const newEquipment = e.target.checked
                      ? [...currentEquipment, 'bodyweight']
                      : currentEquipment.filter(eq => eq !== 'bodyweight');
                    handleGoalChange('equipmentAccess', newEquipment);
                  }}
                  style={{ marginRight: '8px' }}
                />
                Oma keho
              </label>
            </SimpleGrid>
          </Field>

          <Field label="Vammat tai rajoitteet (valinnainen)">
            <Textarea
              placeholder="Kerro mahdollisista vammoista tai rajoitteista..."
              value={userGoals.injuries?.join(', ') || ''}
              onChange={e =>
                handleGoalChange(
                  'injuries',
                  e.target.value
                    .split(',')
                    .map(s => s.trim())
                    .filter(s => s)
                )
              }
            />
          </Field>

          <HStack gap={4} width="100%">
            <Field label="Nykyinen paino (kg)">
              <NumberInputRoot
                min={30}
                max={200}
                value={userGoals.currentWeight?.toString() || ''}
                onValueChange={({ value }) =>
                  handleGoalChange(
                    'currentWeight',
                    parseInt(value) || undefined
                  )
                }
              >
                <NumberInputField placeholder="Valinnainen" />
              </NumberInputRoot>
            </Field>

            <Field label="Tavoitepaino (kg)">
              <NumberInputRoot
                min={30}
                max={200}
                value={userGoals.targetWeight?.toString() || ''}
                onValueChange={({ value }) =>
                  handleGoalChange('targetWeight', parseInt(value) || undefined)
                }
              >
                <NumberInputField placeholder="Valinnainen" />
              </NumberInputRoot>
            </Field>
          </HStack>
        </VStack>
      </Box>
    </VStack>
  );

  const renderStep3 = () => (
    <VStack gap={6} align="stretch">
      <Box>
        <Heading size="md" mb={4}>
          Yhteenveto
        </Heading>

        <Card.Root>
          <Card.Body>
            <VStack gap={3} align="start">
              <HStack>
                <Badge colorPalette="blue">Kuntotaso:</Badge>
                <Text>
                  {userGoals.fitnessLevel === 'beginner'
                    ? 'Aloittelija'
                    : userGoals.fitnessLevel === 'intermediate'
                      ? 'Keskitaso'
                      : 'Edistynyt'}
                </Text>
              </HStack>

              <HStack>
                <Badge colorPalette="green">Tavoitteet:</Badge>
                <Text>
                  {userGoals.primaryGoals
                    ?.map(goal => {
                      const goalMap: Record<string, string> = {
                        strength: 'Voima',
                        muscle_gain: 'Lihasmassa',
                        endurance: 'Kestävyys',
                        weight_loss: 'Painonpudotus',
                      };
                      return goalMap[goal] || goal;
                    })
                    .join(', ')}
                </Text>
              </HStack>

              <HStack>
                <Badge colorPalette="purple">Harjoittelu:</Badge>
                <Text>
                  {userGoals.availableDays} päivää/viikko,{' '}
                  {userGoals.sessionDuration} min/kerta
                </Text>
              </HStack>

              <HStack>
                <Badge colorPalette="orange">Varusteet:</Badge>
                <Text>
                  {userGoals.equipmentAccess
                    ?.map(eq => {
                      const equipMap: Record<string, string> = {
                        dumbbells: 'Käsipainot',
                        barbells: 'Tangot',
                        machines: 'Laitteet',
                        cables: 'Taljat',
                        bodyweight: 'Oma keho',
                      };
                      return equipMap[eq] || eq;
                    })
                    .join(', ')}
                </Text>
              </HStack>
            </VStack>
          </Card.Body>
        </Card.Root>

        <Alert status="info" mt={4} title="Info">
          <Text fontSize="sm">
            AI luo sinulle henkilökohtaisen harjoitusohjelman näiden tietojen
            perusteella. Ohjelma mukautuu automaattisesti edistymisesi mukaan.
          </Text>
        </Alert>
      </Box>
    </VStack>
  );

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
            <Text color="gray.600" textAlign="center" px={2}>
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
        onOpenChange={({ open }) => !open && handleCloseModal()}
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

              {step === 1 && renderStep1()}
              {step === 2 && renderStep2()}
              {step === 3 && renderStep3()}
            </VStack>
          </DialogBody>
          <DialogFooter>
            <HStack gap={3}>
              {step > 1 && (
                <Button
                  variant="ghost"
                  onClick={() => setStep(step - 1)}
                  disabled={isGenerating}
                >
                  Takaisin
                </Button>
              )}

              {step < 3 ? (
                <Button
                  colorPalette="blue"
                  onClick={() => setStep(step + 1)}
                  disabled={
                    (step === 1 &&
                      (!userGoals.fitnessLevel ||
                        !userGoals.primaryGoals?.length)) ||
                    (step === 2 && !userGoals.equipmentAccess?.length)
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
