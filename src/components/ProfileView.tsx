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
import { toaster } from '@/components/ui/toaster-store';
import { notificationService } from '@/lib/notificationService';
import { useEffect, useReducer } from 'react';
import { useAuth } from '@/context/AuthContext';
import { updateUserProfile, getUser } from '@/lib/firestore';
import { User } from '@/types';
import WorkoutProgramBuilder from './WorkoutProgramBuilder';
import { PageHeading } from '@/components/ui/page-heading';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { useColorModeValue } from '@/components/ui/color-mode';
import { UserRound } from 'lucide-react';
import { ProfileDataCards } from '@/components/ProfileDataCards';

interface ProfileState {
  userProfile: User | null;
  weeklyFrequency: number;
  defaultSets: number;
  defaultReps: number;
  loading: boolean;
}

type ProfileAction =
  | { type: 'LOAD_PROFILE'; profile: User }
  | { type: 'SET_WEEKLY_FREQUENCY'; value: number }
  | { type: 'SET_DEFAULT_SETS'; value: number }
  | { type: 'SET_DEFAULT_REPS'; value: number }
  | { type: 'SAVE_START' }
  | { type: 'SAVE_END'; profile: User | null };

const initialProfileState: ProfileState = {
  userProfile: null,
  weeklyFrequency: 3,
  defaultSets: 3,
  defaultReps: 10,
  loading: false,
};

function profileReducer(
  state: ProfileState,
  action: ProfileAction
): ProfileState {
  switch (action.type) {
    case 'LOAD_PROFILE':
      return {
        ...state,
        userProfile: action.profile,
        weeklyFrequency: action.profile.weeklyGymFrequency || 3,
        defaultSets: action.profile.defaultSets || 3,
        defaultReps: action.profile.defaultReps || 10,
      };
    case 'SET_WEEKLY_FREQUENCY':
      return { ...state, weeklyFrequency: action.value };
    case 'SET_DEFAULT_SETS':
      return { ...state, defaultSets: action.value };
    case 'SET_DEFAULT_REPS':
      return { ...state, defaultReps: action.value };
    case 'SAVE_START':
      return { ...state, loading: true };
    case 'SAVE_END':
      return action.profile
        ? {
            ...state,
            loading: false,
            userProfile: action.profile,
            weeklyFrequency: action.profile.weeklyGymFrequency || 3,
            defaultSets: action.profile.defaultSets || 3,
            defaultReps: action.profile.defaultReps || 10,
          }
        : { ...state, loading: false };
    default:
      return state;
  }
}

export default function ProfileView() {
  const helperTextFg = useColorModeValue('gray.600', 'gray.300');
  const { user, signOut } = useAuth();
  const [
    { userProfile, weeklyFrequency, defaultSets, defaultReps, loading },
    dispatchProfile,
  ] = useReducer(profileReducer, initialProfileState);

  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadUserProfile = async () => {
      if (!user?.email) return;
      try {
        const profile = await getUser(user.email);
        if (cancelled) return;
        if (profile) {
          dispatchProfile({ type: 'LOAD_PROFILE', profile });
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Error loading user profile:', error);
      }
    };
    void loadUserProfile();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSave = async () => {
    if (!user?.email) return;

    dispatchProfile({ type: 'SAVE_START' });
    try {
      await updateUserProfile(user.email, {
        weeklyGymFrequency: weeklyFrequency,
        defaultSets,
        defaultReps,
      });

      notificationService.profileUpdated();

      const updatedProfile = await getUser(user.email);
      dispatchProfile({ type: 'SAVE_END', profile: updatedProfile });
    } catch (error) {
      console.error('Error updating profile:', error);
      notificationService.profileUpdateError();
      dispatchProfile({ type: 'SAVE_END', profile: null });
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
                    dispatchProfile({
                      type: 'SET_WEEKLY_FREQUENCY',
                      value: parseInt(value) || 3,
                    })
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
                      dispatchProfile({
                        type: 'SET_DEFAULT_SETS',
                        value: parseInt(value) || 3,
                      })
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
                      dispatchProfile({
                        type: 'SET_DEFAULT_REPS',
                        value: parseInt(value) || 10,
                      })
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
                      ).toLocaleDateString('fi-FI', {
                        timeZone: 'Europe/Helsinki',
                      })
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
                    if (profile) {
                      dispatchProfile({ type: 'LOAD_PROFILE', profile });
                    }
                  });
                }
              }}
            />
          </Card.Body>
        </Card.Root>

        <ProfileDataCards
          email={user?.email ?? undefined}
          helperTextFg={helperTextFg}
          onDeleted={signOut}
        />
      </VStack>
    </Container>
  );
}
