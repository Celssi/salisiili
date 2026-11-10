import { NumberInput as ChakraNumberInput } from '@chakra-ui/react';
import * as React from 'react';

interface NumberInputProps extends ChakraNumberInput.RootProps {
  hideControls?: boolean;
}

export function NumberInputRoot({
  ref,
  ...props
}: NumberInputProps & { ref?: React.Ref<HTMLDivElement> }) {
  const { children, hideControls = false, ...rest } = props;
  return (
    <ChakraNumberInput.Root ref={ref} variant="outline" {...rest}>
      {children}
      {!hideControls && (
        <ChakraNumberInput.Control>
          <ChakraNumberInput.IncrementTrigger aria-label="Lisää arvoa" />
          <ChakraNumberInput.DecrementTrigger aria-label="Vähennä arvoa" />
        </ChakraNumberInput.Control>
      )}
    </ChakraNumberInput.Root>
  );
}

export const NumberInputField = ChakraNumberInput.Input;
