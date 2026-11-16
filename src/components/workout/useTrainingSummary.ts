'use client';

import { useState } from 'react';
import { toaster } from '@/components/ui/toaster-store';
import { savePausedWeeks } from '@/lib/firestore';
import {
  muscleBalance,
  recordEvents,
  tonnage,
  tonnageComparison,
  weekChain,
  weekKey,
} from '@/lib/training';
import type { TrainingSummary } from '@/components/workout/TrainingPanel';
import type { User, Workout, WorkoutProgram } from '@/types';

const DEFAULT_GOAL = 3;
const RECENT_RECORD_DAYS = 30;

/** The home screen's game summary, plus marking this week as a break. */
export function useTrainingSummary(input: {
  email: string | null | undefined;
  history: { workouts: Workout[]; loaded: boolean };
  userProfile: User | null;
  activeProgram: WorkoutProgram | null;
}): { summary: TrainingSummary | null; onTogglePause: () => void } {
  const [pausedOverride, setPausedOverride] = useState<string[] | null>(null);
  const pausedWeeks = pausedOverride ?? input.userProfile?.pausedWeeks ?? [];

  const onTogglePause = () => {
    if (!input.email) return;
    const current = weekKey(new Date());
    const next = pausedWeeks.includes(current)
      ? pausedWeeks.filter(week => week !== current)
      : [...pausedWeeks, current].sort().slice(-60);
    setPausedOverride(next);
    savePausedWeeks(input.email, next).catch(() =>
      toaster.create({ type: 'error', title: 'Tauon tallennus epäonnistui' })
    );
  };

  if (!input.history.loaded) return { summary: null, onTogglePause };

  const now = new Date();
  const workouts = input.history.workouts;
  const goal =
    input.userProfile?.weeklyGymFrequency ||
    input.activeProgram?.weeklyFrequency ||
    DEFAULT_GOAL;
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const monthTonnage = tonnage(workouts, monthStart);
  const recentSince = now.getTime() - RECENT_RECORD_DAYS * 24 * 60 * 60 * 1000;

  return {
    summary: {
      chain: weekChain(workouts, now, goal, pausedWeeks),
      monthTonnage,
      comparison: tonnageComparison(monthTonnage),
      balance: muscleBalance(workouts, now),
      records: recordEvents(workouts)
        .filter(event => event.millis >= recentSince)
        .reverse()
        .slice(0, 4),
    },
    onTogglePause,
  };
}
