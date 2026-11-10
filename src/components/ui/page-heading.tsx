'use client';

import { HStack, Heading, Icon, Box } from '@chakra-ui/react';
import type { PageHeadingProps } from './page-heading.utils';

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
        as="h1"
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
