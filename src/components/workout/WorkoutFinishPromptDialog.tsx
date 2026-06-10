'use client';

import { Button, VStack, Text } from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Check } from 'lucide-react';

interface WorkoutFinishPromptDialogProps {
  open: boolean;
  onClose: () => void;
  onFinish: () => void;
  secondaryTextFg: string;
}

export function WorkoutFinishPromptDialog({
  open,
  onClose,
  onFinish,
  secondaryTextFg,
}: WorkoutFinishPromptDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>🎉 Treeni valmis!</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <VStack gap={4} align="stretch">
            <Text fontSize="lg" textAlign="center">
              Olet suorittanut kaikki liikkeet!
            </Text>
            <Text color={secondaryTextFg} textAlign="center">
              Haluatko lopettaa treenin?
            </Text>
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Jatka vielä
          </Button>
          <Button
            colorPalette="green"
            onClick={() => {
              onClose();
              onFinish();
            }}
          >
            <Check size={16} />
            Lopeta treeni
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
