'use client';

import { Button } from '@chakra-ui/react';
import type { ButtonProps } from '@chakra-ui/react';
import * as React from 'react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export interface DestructiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (details: { open: boolean }) => void;
  title: string;
  children: React.ReactNode;
  cancelRef?: React.RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onConfirm: () => void;
  cancelLabel?: string;
  confirmLabel?: string;
  confirmLoading?: boolean;
  confirmLoadingText?: string;
  confirmButtonProps?: Omit<ButtonProps, 'onClick' | 'children'>;
}

export function DestructiveConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  cancelRef,
  onCancel,
  onConfirm,
  cancelLabel = 'Peruuta',
  confirmLabel = 'Poista',
  confirmLoading,
  confirmLoadingText,
  confirmButtonProps,
}: DestructiveConfirmDialogProps) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle fontSize="lg" fontWeight="bold">
            {title}
          </DialogTitle>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody>{children}</DialogBody>

        <DialogFooter>
          <Button ref={cancelRef} variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            {...confirmButtonProps}
            colorPalette="red"
            onClick={onConfirm}
            ml={3}
            loading={confirmLoading}
            loadingText={confirmLoadingText}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
