import { createSystem, defaultConfig } from '@chakra-ui/react';

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: `'Geist', sans-serif` },
        body: { value: `'Geist', sans-serif` },
      },
      colors: {
        bg: {
          canvas: { value: '#faf6ee' },
        },
        // Pääväri: teali (colorPalette="blue" säilyy, sävyt uudet)
        blue: {
          50: { value: '#f0fdfa' },
          100: { value: '#ccfbf1' },
          200: { value: '#99f6e4' },
          300: { value: '#5eead4' },
          400: { value: '#2dd4bf' },
          500: { value: '#14b8a6' },
          600: { value: '#0d9488' },
          700: { value: '#0f766e' },
          800: { value: '#115e59' },
          900: { value: '#134e4a' },
        },
        green: {
          50: { value: '#f0fdf4' },
          100: { value: '#dcfce7' },
          200: { value: '#bbf7d0' },
          300: { value: '#86efac' },
          400: { value: '#4ade80' },
          500: { value: '#22c55e' },
          600: { value: '#16a34a' },
          700: { value: '#15803d' },
          800: { value: '#166534' },
          900: { value: '#14532d' },
        },
        gray: {
          // Warm cream neutrals shared with Paperi and Reseptori.
          50: { value: '#faf6ee' },
          100: { value: '#f3ede2' },
          200: { value: '#e8dfcf' },
          300: { value: '#d8ccb8' },
          400: { value: '#9ca3af' },
          500: { value: '#6b7280' },
          600: { value: '#4b5563' },
          700: { value: '#374151' },
          800: { value: '#1f2937' },
          900: { value: '#111827' },
          950: { value: '#030712' },
        },
      },
    },
    semanticTokens: {
      colors: {
        // Primary teal: white text on #0d9488 is only 3.7:1, #0f766e is 5.5:1.
        blue: {
          solid: { value: { base: '#0f766e', _dark: '{colors.blue.500}' } },
          fg: { value: { base: '#115e59', _dark: '{colors.blue.300}' } },
          focusRing: {
            value: { base: '#0f766e', _dark: '{colors.blue.400}' },
          },
          border: { value: { base: '#0f766e', _dark: '{colors.blue.400}' } },
        },
        bg: {
          DEFAULT: {
            value: {
              base: '#fffdf9',
              // Hiilenharmaa sivupinta (ei musta)
              _dark: '#252a32',
            },
          },
          subtle: {
            value: {
              base: '{colors.gray.50}',
              _dark: '#1e2329',
            },
          },
          panel: {
            value: {
              base: '#fffdf9',
              _dark: '#2d343e',
            },
          },
          muted: {
            value: {
              base: '{colors.gray.100}',
              _dark: '#353c48',
            },
          },
        },
        fg: {
          DEFAULT: {
            value: {
              base: '{colors.gray.900}',
              _dark: '{colors.gray.50}',
            },
          },
          muted: {
            value: {
              base: '{colors.gray.600}',
              _dark: '{colors.gray.200}',
            },
          },
          subtle: {
            value: {
              base: '{colors.gray.500}',
              _dark: '{colors.gray.300}',
            },
          },
        },
      },
    },
  },
});
