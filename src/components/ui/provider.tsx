'use client';

import { ChakraProvider } from '@chakra-ui/react';
import { LazyMotion, domAnimation } from 'framer-motion';
import { system } from '@/lib/theme';
import { ColorModeProvider, type ColorModeProviderProps } from './color-mode';
import { EmotionRegistry } from './emotion-registry';

export function Provider(props: ColorModeProviderProps) {
  return (
    <EmotionRegistry>
      <LazyMotion features={domAnimation} strict>
        <ChakraProvider value={system}>
          <ColorModeProvider defaultTheme="light" {...props} />
        </ChakraProvider>
      </LazyMotion>
    </EmotionRegistry>
  );
}
