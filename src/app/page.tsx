'use client';

import { useState, useEffect, Suspense } from 'react';
import { Box, Spinner, Center } from '@chakra-ui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMotionSafeTransition, motionTransition } from '@/lib/motion';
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
import HistoriaView from '@/components/HistoriaView';

// Component that handles search params logic
function HomeContent() {
  const { user, loading, isAllowedUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Derive view directly from URL so direct navigation (e.g. ?view=history) works
  const viewFromUrl = searchParams.get('view');
  const activeView: WorkoutView =
    viewFromUrl &&
    [
      'current',
      'calendar',
      'stats',
      'history',
      'profile',
      'exercises',
    ].includes(viewFromUrl)
      ? (viewFromUrl as WorkoutView)
      : 'current';

  const [hasOngoingWorkout, setHasOngoingWorkout] = useState(false);

  // Register PWA service worker and get install state
  const { isInstallable, installPWA } = usePWA();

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
    let cancelled = false;
    const email = user?.email;

    const checkOngoingWorkout = async () => {
      if (!email) {
        setHasOngoingWorkout(false);
        return;
      }
      const ongoing = await getUserOngoingWorkout(email);
      if (!cancelled) {
        setHasOngoingWorkout(!!ongoing);
      }
    };
    checkOngoingWorkout();

    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const viewTransition = useMotionSafeTransition(motionTransition.view);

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
      case 'history':
        return <HistoriaView />;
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
    <Box minH="100vh" bg="bg.subtle">
      <AppHeader
        activeView={activeView}
        onViewChange={handleViewChange}
        isInstallable={isInstallable}
        onInstall={installPWA}
        hasOngoingWorkout={hasOngoingWorkout}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={activeView}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={viewTransition}
          style={{ minHeight: '60vh' }}
        >
          {renderView()}
        </motion.div>
      </AnimatePresence>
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
