'use client';

import { ChakraProvider } from '@chakra-ui/react';
import { LazyMotion, domAnimation } from 'framer-motion';
import { system } from '@/lib/theme';
import { ColorModeProvider, type ColorModeProviderProps } from './color-mode';

export function Provider(props: ColorModeProviderProps) {
  return (
    <LazyMotion features={domAnimation} strict>
      <ChakraProvider value={system}>
        <ColorModeProvider defaultTheme="light" {...props} />
      </ChakraProvider>
    </LazyMotion>
  );
}
