'use client';

import { useReducedMotion } from 'framer-motion';
import type { Transition } from 'framer-motion';

export const motionTransition = {
  fast: { duration: 0.2, ease: 'easeOut' } satisfies Transition,
  view: { duration: 0.25, ease: 'easeOut' } satisfies Transition,
  stagger: { staggerChildren: 0.02, delayChildren: 0.04 } satisfies Transition,
} as const;

export function useMotionSafeTransition(
  normal: Transition = motionTransition.view
): Transition {
  const reduce = useReducedMotion();
  if (reduce) {
    return { duration: 0 };
  }
  return normal;
}
