import { Slider as ChakraSlider, For, HStack } from '@chakra-ui/react';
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
  const value = defaultValue ?? valueProp;

  const marks = marksProp?.map(mark => {
    if (typeof mark === 'number') return { value: mark, label: undefined };
    return mark;
  });

  const hasMarkLabel = !!marks?.some(mark => mark.label);

  return (
    <ChakraSlider.Root ref={ref} thumbAlignment="center" {...rest}>
      {label && !showValue && <ChakraSlider.Label>{label}</ChakraSlider.Label>}
      {label && showValue && (
        <HStack justify="space-between">
          <ChakraSlider.Label>{label}</ChakraSlider.Label>
          <ChakraSlider.ValueText />
        </HStack>
      )}
      <ChakraSlider.Control data-has-mark-label={hasMarkLabel || undefined}>
        <ChakraSlider.Track>
          <ChakraSlider.Range />
        </ChakraSlider.Track>
        <SliderThumbs value={value} />
        <SliderMarks marks={marks} />
      </ChakraSlider.Control>
    </ChakraSlider.Root>
  );
}

function SliderThumbs(props: { value?: number[] }) {
  const { value } = props;
  return (
    <For each={value}>
      {(thumbValue, index) => (
        <ChakraSlider.Thumb key={`thumb-${thumbValue}`} index={index}>
          <ChakraSlider.HiddenInput />
        </ChakraSlider.Thumb>
      )}
    </For>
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
