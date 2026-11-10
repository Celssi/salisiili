import { Slider as ChakraSlider, HStack } from '@chakra-ui/react';
import * as React from 'react';

export interface SliderProps extends ChakraSlider.RootProps {
  marks?: Array<number | { value: number; label: React.ReactNode }>;
  label?: React.ReactNode;
  showValue?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}

export function Slider({
  ref,
  marks: marksProp,
  label,
  showValue,
  defaultValue,
  value: valueProp,
  ...rest
}: SliderProps) {
  // Thumbs follow whichever value source the caller uses. Both must also be
  // passed to Root, otherwise the slider silently falls back to `min` while
  // the caller still shows its own value.
  const value = valueProp ?? defaultValue;

  const marks = marksProp?.map(mark => {
    if (typeof mark === 'number') return { value: mark, label: undefined };
    return mark;
  });

  const hasMarkLabel = !!marks?.some(mark => mark.label);

  return (
    <ChakraSlider.Root
      ref={ref}
      thumbAlignment="center"
      value={valueProp}
      defaultValue={defaultValue}
      {...rest}
    >
      {label && !showValue && <ChakraSlider.Label>{label}</ChakraSlider.Label>}
      {label && showValue && (
        <HStack justify="space-between">
          <ChakraSlider.Label>{label}</ChakraSlider.Label>
          <ChakraSlider.ValueText />
        </HStack>
      )}
      {/* At least 44px tall so the track is easy to hit on touch screens. */}
      <ChakraSlider.Control
        data-has-mark-label={hasMarkLabel || undefined}
        minH="44px"
        cursor="pointer"
      >
        <ChakraSlider.Track>
          <ChakraSlider.Range />
        </ChakraSlider.Track>
        <SliderThumbs value={value} />
        <SliderMarks marks={marks} />
      </ChakraSlider.Control>
    </ChakraSlider.Root>
  );
}

// Slot identity, not the numeric value. A value key remounts the thumb on
// every change and drops keyboard focus. Chakra still addresses thumbs by slot.
const THUMB_SLOTS = ['start', 'end', 'third', 'fourth'] as const;
const THUMB_INDEX: Record<(typeof THUMB_SLOTS)[number], number> = {
  start: 0,
  end: 1,
  third: 2,
  fourth: 3,
};

function SliderThumbs(props: { value?: number[] }) {
  const count = props.value?.length ?? 0;
  return (
    <>
      {THUMB_SLOTS.slice(0, count).map(slot => (
        <ChakraSlider.Thumb
          key={slot}
          index={THUMB_INDEX[slot]}
          boxSize="6"
          _focusVisible={{
            outline: '3px solid',
            outlineColor: 'blue.focusRing',
            outlineOffset: '2px',
          }}
        >
          <ChakraSlider.HiddenInput />
        </ChakraSlider.Thumb>
      ))}
    </>
  );
}

interface SliderMarksProps {
  marks?: Array<number | { value: number; label: React.ReactNode }>;
}

function SliderMarks({
  ref,
  marks,
}: SliderMarksProps & { ref?: React.Ref<HTMLDivElement> }) {
  if (!marks?.length) return null;

  return (
    <ChakraSlider.MarkerGroup ref={ref}>
      {marks.map(mark => {
        const value = typeof mark === 'number' ? mark : mark.value;
        const label = typeof mark === 'number' ? undefined : mark.label;
        return (
          <ChakraSlider.Marker key={value} value={value}>
            <ChakraSlider.MarkerIndicator />
            {label}
          </ChakraSlider.Marker>
        );
      })}
    </ChakraSlider.MarkerGroup>
  );
}
