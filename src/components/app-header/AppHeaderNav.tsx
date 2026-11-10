'use client';

import { Button, HStack } from '@chakra-ui/react';
import { WorkoutView } from '@/types';
import { OngoingWorkoutIndicator } from '@/components/app-header/OngoingWorkoutIndicator';

const NAV_ITEMS: { view: WorkoutView; label: string }[] = [
  { view: 'current', label: 'Treeni' },
  { view: 'calendar', label: 'Kalenteri' },
  { view: 'stats', label: 'Tilastot' },
  { view: 'history', label: 'Historia' },
  { view: 'exercises', label: 'Liikkeet' },
  { view: 'profile', label: 'Profiili' },
];

const MOBILE_NAV_ITEMS: { view: WorkoutView; label: string }[] = [
  { view: 'current', label: '🏋️ Treeni' },
  { view: 'calendar', label: '📅 Kalenteri' },
  { view: 'stats', label: '📊 Tilastot' },
  { view: 'history', label: '📜 Historia' },
  { view: 'exercises', label: '💪 Liikkeet' },
  { view: 'profile', label: '⚙️ Profiili' },
];

interface NavButtonProps {
  view: WorkoutView;
  label: string;
  activeView: WorkoutView;
  onClick: (view: WorkoutView) => void;
  variant?: 'desktop' | 'mobile';
  hasOngoingWorkout?: boolean;
}

function NavButton({
  view,
  label,
  activeView,
  onClick,
  variant = 'desktop',
  hasOngoingWorkout,
}: NavButtonProps) {
  const isActive = activeView === view;
  const showIndicator = view === 'current' && hasOngoingWorkout;

  if (variant === 'desktop') {
    return (
      <Button
        size="sm"
        variant={isActive ? 'solid' : 'ghost'}
        colorPalette="blue"
        onClick={() => onClick(view)}
        position="relative"
        aria-current={isActive ? 'page' : undefined}
      >
        {label}
        {showIndicator && <OngoingWorkoutIndicator variant="desktop" />}
      </Button>
    );
  }

  return (
    <Button
      variant={isActive ? 'solid' : 'ghost'}
      colorPalette={isActive ? 'blue' : 'gray'}
      justifyContent="flex-start"
      w="full"
      onClick={() => onClick(view)}
      size="lg"
      minH="44px"
      position="relative"
      aria-current={isActive ? 'page' : undefined}
    >
      {label}
      {showIndicator && <OngoingWorkoutIndicator variant="mobile" />}
    </Button>
  );
}

interface DesktopNavProps {
  activeView: WorkoutView;
  onViewChange: (view: WorkoutView) => void;
  hasOngoingWorkout?: boolean;
}

export function DesktopNav({
  activeView,
  onViewChange,
  hasOngoingWorkout,
}: DesktopNavProps) {
  return (
    <HStack gap={2}>
      {NAV_ITEMS.map(item => (
        <NavButton
          key={item.view}
          view={item.view}
          label={item.label}
          activeView={activeView}
          onClick={onViewChange}
          hasOngoingWorkout={hasOngoingWorkout}
        />
      ))}
    </HStack>
  );
}

interface MobileNavLinksProps {
  activeView: WorkoutView;
  onViewClick: (view: WorkoutView) => void;
  hasOngoingWorkout?: boolean;
}

export function MobileNavLinks({
  activeView,
  onViewClick,
  hasOngoingWorkout,
}: MobileNavLinksProps) {
  return (
    <>
      {MOBILE_NAV_ITEMS.map(item => (
        <NavButton
          key={item.view}
          view={item.view}
          label={item.label}
          activeView={activeView}
          onClick={onViewClick}
          variant="mobile"
          hasOngoingWorkout={hasOngoingWorkout}
        />
      ))}
    </>
  );
}
