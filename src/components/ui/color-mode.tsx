'use client';

import type { IconButtonProps } from '@chakra-ui/react';
import { ClientOnly, IconButton, Skeleton } from '@chakra-ui/react';
import { ThemeProvider, useTheme } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import * as React from 'react';
import { LuMoon, LuSun } from 'react-icons/lu';

export interface ColorModeProviderProps extends ThemeProviderProps {}

export function ColorModeProvider(props: ColorModeProviderProps) {
  return (
    <ThemeProvider attribute="class" disableTransitionOnChange {...props} />
  );
}

type ColorMode = 'light' | 'dark';

/** Aligns with `html.dark` from next-themes before React state catches up. */
function resolveColorMode(
  forcedTheme: string | undefined,
  resolvedTheme: string | undefined
): ColorMode {
  const explicit = forcedTheme ?? resolvedTheme;
  if (explicit === 'dark') return 'dark';
  if (explicit === 'light') return 'light';
  if (typeof document !== 'undefined') {
    if (document.documentElement.classList.contains('dark')) return 'dark';
  }
  return 'light';
}

interface UseColorModeReturn {
  colorMode: ColorMode;
  setColorMode: (colorMode: ColorMode) => void;
  toggleColorMode: () => void;
}

function useColorMode(): UseColorModeReturn {
  const { resolvedTheme, setTheme, forcedTheme } = useTheme();
  const colorMode = resolveColorMode(forcedTheme, resolvedTheme);
  const toggleColorMode = () => {
    setTheme(colorMode === 'dark' ? 'light' : 'dark');
  };
  return {
    colorMode,
    setColorMode: setTheme,
    toggleColorMode,
  };
}

export function useColorModeValue<T>(light: T, dark: T) {
  const { resolvedTheme, forcedTheme } = useTheme();
  return resolveColorMode(forcedTheme, resolvedTheme) === 'dark' ? dark : light;
}

function ColorModeIcon() {
  const { colorMode } = useColorMode();
  return colorMode === 'dark' ? <LuMoon /> : <LuSun />;
}

interface ColorModeButtonProps extends Omit<IconButtonProps, 'aria-label'> {}

export function ColorModeButton({
  ref,
  ...props
}: ColorModeButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  const { toggleColorMode } = useColorMode();
  return (
    <ClientOnly fallback={<Skeleton boxSize="11" />}>
      <IconButton
        onClick={toggleColorMode}
        variant="ghost"
        aria-label="Vaihda väriteema"
        size="md"
        minW="44px"
        minH="44px"
        ref={ref}
        {...props}
        css={{
          _icon: {
            width: '5',
            height: '5',
          },
        }}
      >
        <ColorModeIcon />
      </IconButton>
    </ClientOnly>
  );
}
