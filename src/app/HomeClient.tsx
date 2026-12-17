'use client';

import { useState, useEffect, Suspense } from 'react';
import { Box, Spinner, Center } from '@chakra-ui/react';
import { m } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { useMotionSafeTransition, motionTransition } from '@/lib/motion';
import { useAuth } from '@/context/AuthContext';
import { WorkoutView } from '@/types';
import { usePWA } from '@/hooks/usePWA';
import { ALLOWED_EMAILS } from '@/lib/firebase';
import {
  getUserOngoingWorkout,
  repairOrphanedExerciseStats,
} from '@/lib/firestore';
import LoginPage from '@/components/LoginPage';
import AppHeader from '@/components/AppHeader';
import WorkoutViewComponent from '@/components/WorkoutView';
import CalendarView from '@/components/CalendarView';
import StatsView from '@/components/StatsView';
import ProfileView from '@/components/ProfileView';
import ExerciseLibrary from '@/components/ExerciseLibrary';
import HistoriaView from '@/components/HistoriaView';

/**
 * One-off cleanup (10.11.2026): a QA test workout with one 1 kg set of
 * Hauiskääntö käsipainoilla was finished and then deleted before deleting
 * recomputed derived data. Rebuild that exercise's stats (and a template
 * target still holding the test weight) from Lauri's remaining history.
 * repairOrphanedExerciseStats is a no-op unless the stats are newer than
 * every remaining set. Runs once per device.
 */
const STATS_REPAIR = {
  key: 'salisiili-stats-repair-2026-11-10',
  exerciseId: 'hauiskaanto-kasipainoilla',
};

const ALL_VIEWS: WorkoutView[] = [
  'current',
  'calendar',
  'stats',
  'history',
  'profile',
  'exercises',
];

function parseView(value: string | null): WorkoutView {
  return value && (ALL_VIEWS as string[]).includes(value)
    ? (value as WorkoutView)
    : 'current';
}

interface ActiveViewProps {
  view: WorkoutView;
  onOngoingWorkoutStatusChange: (hasOngoing: boolean) => void;
}

function ActiveView({ view, onOngoingWorkoutStatusChange }: ActiveViewProps) {
  switch (view) {
    case 'current':
      return (
        <WorkoutViewComponent
          onOngoingWorkoutStatusChange={onOngoingWorkoutStatusChange}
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
          onOngoingWorkoutStatusChange={onOngoingWorkoutStatusChange}
        />
      );
  }
}

function HomeContent() {
  const { user, loading, isAllowedUser } = useAuth();
  const searchParams = useSearchParams();
  const activeView = parseView(searchParams.get('view'));
  // Views stay mounted after the first visit so a revisit shows the previous
  // data instantly; the rest are prefetched (mounted hidden) once idle.
  const [visitedViews, setVisitedViews] = useState<WorkoutView[]>([activeView]);
  useEffect(() => {
    setVisitedViews(prev =>
      prev.includes(activeView) ? prev : [...prev, activeView]
    );
  }, [activeView]);
  const viewsToRender = visitedViews.includes(activeView)
    ? visitedViews
    : [...visitedViews, activeView];

  const [hasOngoingWorkout, setHasOngoingWorkout] = useState(false);

  const { isInstallable, installPWA } = usePWA();

  const handleViewChange = (view: WorkoutView) => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === 'current') {
      params.delete('view');
    } else {
      params.set('view', view);
    }
    const newUrl = params.toString() ? `/?${params.toString()}` : '/';
    // Client-only URL update: Next syncs useSearchParams with the native
    // History API, so no server round trip blocks the tab switch.
    window.history.pushState(null, '', newUrl);
  };

  const isSignedIn = !!user && isAllowedUser(user.email);
  useEffect(() => {
    if (!isSignedIn) return;
    const prefetch = () => setVisitedViews(ALL_VIEWS);
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 1500);
    return () => clearTimeout(id);
  }, [isSignedIn]);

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

  useEffect(() => {
    if (!isSignedIn || !user?.email || !ALLOWED_EMAILS.includes(user.email))
      return;
    try {
      if (localStorage.getItem(STATS_REPAIR.key)) return;
    } catch {
      return;
    }
    repairOrphanedExerciseStats(user.email, STATS_REPAIR.exerciseId)
      .then(result => {
        console.info(`[Salisiili] stats repair: ${result}`);
        try {
          localStorage.setItem(STATS_REPAIR.key, result);
        } catch {
          // Storage unavailable: the repair is idempotent, it may run again.
        }
      })
      .catch(error => console.error('Stats repair failed:', error));
  }, [isSignedIn, user?.email]);

  const viewTransition = useMotionSafeTransition(motionTransition.view);

  const updateOngoingWorkoutStatus = (hasOngoing: boolean) => {
    setHasOngoingWorkout(hasOngoing);
  };

  if (loading) {
    return (
      <Center as="main" h="100vh" aria-busy="true">
        <Spinner size="xl" color="blue.500" aria-label="Ladataan" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return (
    <Box minH="100vh" bg="bg.subtle">
      <AppHeader
        activeView={activeView}
        onViewChange={handleViewChange}
        isInstallable={isInstallable}
        onInstall={installPWA}
        hasOngoingWorkout={hasOngoingWorkout}
      />
      <Box as="main" id="sisalto">
        {viewsToRender.map(view => (
          <m.div
            key={view}
            hidden={view !== activeView}
            initial={false}
            animate={
              view === activeView ? { opacity: 1, x: 0 } : { opacity: 0, x: 10 }
            }
            transition={viewTransition}
            style={{ minHeight: '60vh' }}
          >
            <ActiveView
              view={view}
              onOngoingWorkoutStatusChange={updateOngoingWorkoutStatus}
            />
          </m.div>
        ))}
      </Box>
    </Box>
  );
}

export default function HomeClient() {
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
