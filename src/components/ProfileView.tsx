'use client';

import {
  Button,
  Container,
  Heading,
  VStack,
  Card,
  Text,
  HStack,
} from '@chakra-ui/react';
import {
  StatRoot,
  StatLabel,
  StatValueText,
  StatHelpText,
} from '@/components/ui/stat';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import { Field } from '@/components/ui/field';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { updateUserProfile, getUser } from '@/lib/firestore';
import { User } from '@/types';
import WorkoutProgramBuilder from './WorkoutProgramBuilder';
import {
  PageHeading,
  PAGE_CONTAINER_PROPS,
} from '@/components/ui/page-heading';
import { useColorModeValue } from '@/components/ui/color-mode';
import { UserRound } from 'lucide-react';

export default function ProfileView() {
  const helperTextFg = useColorModeValue('gray.500', 'gray.300');
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [weeklyFrequency, setWeeklyFrequency] = useState(3);
  const [defaultSets, setDefaultSets] = useState(3);
  const [defaultReps, setDefaultReps] = useState(10);
  const [loading, setLoading] = useState(false);
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  useEffect(() => {
    const loadUserProfile = async () => {
      if (user?.email) {
        const profile = await getUser(user.email);
        if (profile) {
          setUserProfile(profile);
          setWeeklyFrequency(profile.weeklyGymFrequency || 3);
          setDefaultSets(profile.defaultSets || 3);
          setDefaultReps(profile.defaultReps || 10);
        }
      }
    };
    loadUserProfile();
  }, [user]);

  const handleSave = async () => {
    if (!user?.email) return;

    setLoading(true);
    try {
      await updateUserProfile(user.email, {
        weeklyGymFrequency: weeklyFrequency,
        defaultSets,
        defaultReps,
      });

      notificationService.profileUpdated();

      // Reload profile
      const updatedProfile = await getUser(user.email);
      if (updatedProfile) {
        setUserProfile(updatedProfile);
        setWeeklyFrequency(updatedProfile.weeklyGymFrequency || 3);
        setDefaultSets(updatedProfile.defaultSets || 3);
        setDefaultReps(updatedProfile.defaultReps || 10);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      notificationService.profileUpdateError();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container {...PAGE_CONTAINER_PROPS}>
      <VStack gap={8} align="stretch">
        <PageHeading icon={UserRound}>Profiili</PageHeading>

        <Card.Root>
          <Card.Header>
            <Heading size="md">Käyttäjätiedot</Heading>
          </Card.Header>
          <Card.Body>
            <VStack align="start" gap={3}>
              <HStack gap={4}>
                <Text fontWeight="semibold">Nimi:</Text>
                <Text>{user?.displayName}</Text>
              </HStack>
              <HStack gap={4}>
                <Text fontWeight="semibold">Sähköposti:</Text>
                <Text>{user?.email}</Text>
              </HStack>
            </VStack>
          </Card.Body>
        </Card.Root>

        <Card.Root>
          <Card.Header>
            <Heading size="md">Treenaustottumukset</Heading>
          </Card.Header>
          <Card.Body>
            <VStack gap={6} align="stretch">
              <Field label="Treenikerrat viikossa">
                <NumberInputRoot
                  value={weeklyFrequency?.toString() || ''}
                  onValueChange={({ value }) =>
                    setWeeklyFrequency(parseInt(value) || 3)
                  }
                  min={1}
                  max={7}
                >
                  <NumberInputField />
                </NumberInputRoot>
                <Text fontSize="sm" color={helperTextFg} mt={1}>
                  Kuinka monta kertaa viikossa käyt salilla
                </Text>
              </Field>

              <HStack gap={8}>
                <Field label="Oletussarjat" flex={1}>
                  <NumberInputRoot
                    value={defaultSets?.toString() || ''}
                    onValueChange={({ value }) =>
                      setDefaultSets(parseInt(value) || 3)
                    }
                    min={1}
                    max={10}
                  >
                    <NumberInputField />
                  </NumberInputRoot>
                </Field>

                <Field label="Oletustoistot" flex={1}>
                  <NumberInputRoot
                    value={defaultReps?.toString() || ''}
                    onValueChange={({ value }) =>
                      setDefaultReps(parseInt(value) || 10)
                    }
                    min={1}
                    max={50}
                  >
                    <NumberInputField />
                  </NumberInputRoot>
                </Field>
              </HStack>

              <Text fontSize="sm" color={helperTextFg}>
                Nämä arvot käytetään oletuksina uusia liikkeitä lisätessä. Voit
                muuttaa niitä treenin aikana.
              </Text>

              <Button
                colorPalette="blue"
                onClick={handleSave}
                loading={loading}
                loadingText="Tallennetaan..."
                size="lg"
              >
                Tallenna asetukset
              </Button>
            </VStack>
          </Card.Body>
        </Card.Root>

        <Card.Root>
          <Card.Header>
            <Heading size="md">Tilastot</Heading>
          </Card.Header>
          <Card.Body>
            <HStack gap={8}>
              <StatRoot>
                <StatLabel>Liittymispäivä</StatLabel>
                <StatValueText fontSize="lg">
                  {userProfile?.createdAt
                    ? new Date(
                        userProfile.createdAt.toMillis()
                      ).toLocaleDateString('fi-FI')
                    : '-'}
                </StatValueText>
                <StatHelpText>Salisiili-jäsenyys</StatHelpText>
              </StatRoot>
              <StatRoot>
                <StatLabel>Tavoitetreenit/vko</StatLabel>
                <StatValueText fontSize="lg">{weeklyFrequency}</StatValueText>
                <StatHelpText>Oma tavoite</StatHelpText>
              </StatRoot>
            </HStack>
          </Card.Body>
        </Card.Root>

        <Card.Root>
          <Card.Header>
            <Heading size="md">Treeniohjelmat</Heading>
          </Card.Header>
          <Card.Body>
            <WorkoutProgramBuilder
              weeklyFrequency={weeklyFrequency}
              onProgramChange={() => {
                // Refresh user profile if needed
                if (user?.email) {
                  getUser(user.email).then(profile => {
                    if (profile) setUserProfile(profile);
                  });
                }
              }}
            />
          </Card.Body>
        </Card.Root>
      </VStack>
    </Container>
  );
}
