'use client';

import { WorkoutHomeScreen } from '@/components/workout/WorkoutHomeScreen';
import { WorkoutActiveScreen } from '@/components/workout/WorkoutActiveScreen';
import { useWorkoutView } from '@/components/workout/useWorkoutView';

interface WorkoutViewProps {
  onOngoingWorkoutStatusChange?: (hasOngoing: boolean) => void;
}

export default function WorkoutView({
  onOngoingWorkoutStatusChange,
}: WorkoutViewProps = {}) {
  const { currentWorkout, homeScreenProps, activeScreenProps } = useWorkoutView(
    {
      onOngoingWorkoutStatusChange,
    }
  );

  if (!currentWorkout) {
    return <WorkoutHomeScreen {...homeScreenProps} />;
  }

  return <WorkoutActiveScreen {...activeScreenProps!} />;
}
