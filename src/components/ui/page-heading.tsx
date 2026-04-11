'use client';

import type { ComponentProps, ReactNode } from 'react';
import {
  HStack,
  Heading,
  Icon,
  Box,
  type HeadingProps,
} from '@chakra-ui/react';
import type { LucideIcon } from 'lucide-react';

/** Yhtenäinen sisällön leveys kaikille päänäkymille (header maxW="6xl"). */
export const PAGE_CONTAINER_PROPS = {
  maxW: '6xl' as const,
  py: { base: 4, md: 8 },
  px: { base: 4, md: 6 },
};

export interface PageHeadingProps extends Omit<HeadingProps, 'children'> {
  icon: LucideIcon;
  children: ReactNode;
  /** HStack-asetukset (esim. w="full", justify) */
  stackProps?: ComponentProps<typeof HStack>;
}

export function PageHeading({
  icon: IconComponent,
  children,
  stackProps,
  ...headingProps
}: PageHeadingProps) {
  const {
    gap = 3,
    align = 'center',
    justify = { base: 'center', md: 'flex-start' },
    w = 'full',
    ...restStack
  } = stackProps ?? {};

  return (
    <HStack gap={gap} align={align} justify={justify} w={w} {...restStack}>
      <Box
        lineHeight={0}
        display="flex"
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
        color="blue.500"
        aria-hidden
      >
        <Icon as={IconComponent} boxSize={{ base: 7, md: 8 }} display="block" />
      </Box>
      <Heading
        size={{ base: 'md', md: 'lg' }}
        lineHeight="shorter"
        display="flex"
        alignItems="center"
        {...headingProps}
      >
        {children}
      </Heading>
    </HStack>
  );
}
