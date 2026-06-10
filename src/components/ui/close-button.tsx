import type { ButtonProps } from '@chakra-ui/react';
import { IconButton as ChakraIconButton } from '@chakra-ui/react';
import * as React from 'react';
import { LuX } from 'react-icons/lu';

type CloseButtonProps = ButtonProps;

export function CloseButton({
  ref,
  ...props
}: CloseButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  return (
    <ChakraIconButton variant="ghost" aria-label="Close" ref={ref} {...props}>
      {props.children ?? <LuX />}
    </ChakraIconButton>
  );
}
