import {
  Popover as ChakraPopover,
  IconButton,
  type IconButtonProps,
  Portal,
} from '@chakra-ui/react';
import * as React from 'react';
import { HiOutlineInformationCircle } from 'react-icons/hi';

interface ToggleTipProps extends ChakraPopover.RootProps {
  showArrow?: boolean;
  portalled?: boolean;
  portalRef?: React.RefObject<HTMLElement | null>;
  content?: React.ReactNode;
  contentProps?: ChakraPopover.ContentProps;
}

function ToggleTip({
  ref,
  ...props
}: ToggleTipProps & { ref?: React.Ref<HTMLDivElement> }) {
  const {
    showArrow,
    children,
    portalled = true,
    content,
    contentProps,
    portalRef,
    ...rest
  } = props;

  return (
    <ChakraPopover.Root
      {...rest}
      positioning={{ ...rest.positioning, gutter: 4 }}
    >
      <ChakraPopover.Trigger asChild>{children}</ChakraPopover.Trigger>
      <Portal disabled={!portalled} container={portalRef}>
        <ChakraPopover.Positioner>
          <ChakraPopover.Content
            width="auto"
            px="2"
            py="1"
            textStyle="xs"
            rounded="sm"
            ref={ref}
            {...contentProps}
          >
            {showArrow && (
              <ChakraPopover.Arrow>
                <ChakraPopover.ArrowTip />
              </ChakraPopover.Arrow>
            )}
            {content}
          </ChakraPopover.Content>
        </ChakraPopover.Positioner>
      </Portal>
    </ChakraPopover.Root>
  );
}

interface InfoTipProps extends Partial<ToggleTipProps> {
  buttonProps?: IconButtonProps | undefined;
}

export function InfoTip({
  ref,
  ...props
}: InfoTipProps & { ref?: React.Ref<HTMLDivElement> }) {
  const { children, buttonProps, ...rest } = props;
  return (
    <ToggleTip content={children} {...rest} ref={ref}>
      <IconButton
        variant="ghost"
        aria-label="Lisätietoja"
        size="2xs"
        colorPalette="gray"
        {...buttonProps}
      >
        <HiOutlineInformationCircle />
      </IconButton>
    </ToggleTip>
  );
}
