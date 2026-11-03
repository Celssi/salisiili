import type { ComponentProps, ReactNode } from 'react';
import { HStack, type HeadingProps } from '@chakra-ui/react';
import type { LucideIcon } from 'lucide-react';

/** Yhtenäinen sisällön leveys kaikille päänäkymille (header maxW="6xl"). */
export const PAGE_CONTAINER_PROPS = {
  maxW: '6xl' as const,
  py: { base: 4, md: 8 },
  px: { base: 3, md: 6 },
};

export interface PageHeadingProps extends Omit<HeadingProps, 'children'> {
  icon: LucideIcon;
  children: ReactNode;
  /** HStack-asetukset (esim. w="full", justify) */
  stackProps?: ComponentProps<typeof HStack>;
}
