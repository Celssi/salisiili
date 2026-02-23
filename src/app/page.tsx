'use client';

import { useState, useEffect, Suspense } from 'react';
import { Box, Spinner, Center } from '@chakra-ui/react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { WorkoutView } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import { getUserOngoingWorkout } from '@/lib/firestore';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import WorkoutViewComponent from '@/components/WorkoutView';
import CalendarView from '@/components/CalendarView';
import StatsView from '@/components/StatsView';
import ProfileView from '@/components/ProfileView';
import ExerciseLibrary from '@/components/ExerciseLibrary';

// Component that handles search params logic
function HomeContent() {
  const { user, loading, isAllowedUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Get view from URL parameter, default to 'current'
  const getViewFromUrl = (): WorkoutView => {
    const view = searchParams.get('view');
    if (
      view &&
      ['current', 'calendar', 'stats', 'profile', 'exercises'].includes(view)
    ) {
      return view as WorkoutView;
    }
    return 'current';
  };

  const [activeView, setActiveView] = useState<WorkoutView>(getViewFromUrl);
  const [hasOngoingWorkout, setHasOngoingWorkout] = useState(false);

  // Register PWA service worker and get install state
  const { isInstallable, installPWA } = usePWA();

  // Update activeView when URL changes
  useEffect(() => {
    setActiveView(getViewFromUrl());
  }, [searchParams]);

  // Function to handle view changes and update URL
  const handleViewChange = (view: WorkoutView) => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === 'current') {
      // Remove the view parameter for the default view to keep URL clean
      params.delete('view');
    } else {
      params.set('view', view);
    }
    const newUrl = params.toString() ? `/?${params.toString()}` : '/';
    router.push(newUrl);
  };

  // Check for ongoing workout
  useEffect(() => {
    const checkOngoingWorkout = async () => {
      if (user?.email) {
        const ongoing = await getUserOngoingWorkout(user.email);
        setHasOngoingWorkout(!!ongoing);
      }
    };
    checkOngoingWorkout();
  }, [user?.email]);

  // Function to update ongoing workout status from child components
  const updateOngoingWorkoutStatus = (hasOngoing: boolean) => {
    setHasOngoingWorkout(hasOngoing);
  };

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" color="blue.500" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  const renderView = () => {
    switch (activeView) {
      case 'current':
        return (
          <WorkoutViewComponent
            onOngoingWorkoutStatusChange={updateOngoingWorkoutStatus}
          />
        );
      case 'calendar':
        return <CalendarView />;
      case 'stats':
        return <StatsView />;
      case 'profile':
        return <ProfileView />;
      case 'exercises':
        return <ExerciseLibrary />;
      default:
        return (
          <WorkoutViewComponent
            onOngoingWorkoutStatusChange={updateOngoingWorkoutStatus}
          />
        );
    }
  };

  return (
    <Box minH="100vh" bg="gray.50">
      <AppHeader
        activeView={activeView}
        onViewChange={handleViewChange}
        isInstallable={isInstallable}
        onInstall={installPWA}
        hasOngoingWorkout={hasOngoingWorkout}
      />
      {renderView()}
    </Box>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <Center h="100vh">
          <Spinner size="xl" color="blue.500" />
        </Center>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
