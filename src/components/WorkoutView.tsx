'use client';

import { Center, Spinner } from '@chakra-ui/react';
import { WorkoutHomeScreen } from '@/components/workout/WorkoutHomeScreen';
import { WorkoutActiveScreen } from '@/components/workout/WorkoutActiveScreen';
import { useWorkoutView } from '@/components/workout/useWorkoutView';

interface WorkoutViewProps {
  onOngoingWorkoutStatusChange?: (hasOngoing: boolean) => void;
}

export default function WorkoutView({
  onOngoingWorkoutStatusChange,
}: WorkoutViewProps = {}) {
  const { currentWorkout, sessionReady, homeScreenProps, activeScreenProps } =
    useWorkoutView({
      onOngoingWorkoutStatusChange,
    });

  if (!sessionReady) {
    return (
      <Center h="40vh">
        <Spinner size="xl" color="blue.500" />
      </Center>
    );
  }

  if (!currentWorkout) {
    return <WorkoutHomeScreen {...homeScreenProps} />;
  }

  return <WorkoutActiveScreen {...activeScreenProps!} />;
}
