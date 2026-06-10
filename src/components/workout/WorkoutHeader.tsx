'use client';

import { VStack, HStack, Button } from '@chakra-ui/react';
import { Plus, Dumbbell } from 'lucide-react';
import { PageHeading } from '@/components/ui/page-heading';

interface WorkoutHeaderProps {
  onAddExercise: () => void;
  onFinishWorkout: () => void;
}

export function WorkoutHeader({
  onAddExercise,
  onFinishWorkout,
}: WorkoutHeaderProps) {
  return (
    <VStack gap={{ base: 5, md: 6 }} align="stretch" pt={{ base: 1, md: 0 }}>
      <PageHeading icon={Dumbbell}>Aktiivinen treeni</PageHeading>
      <HStack
        gap={4}
        justify={{ base: 'center', md: 'flex-end' }}
        wrap={{ base: 'wrap', md: 'nowrap' }}
      >
        <Button
          onClick={onAddExercise}
          size={{ base: 'md', md: 'sm' }}
          variant="outline"
          flex={{ base: '1', md: '0' }}
          minW={{ base: 'auto', md: 'auto' }}
          rounded="lg"
        >
          <Plus size={16} />
          Lisää liike
        </Button>
        <Button
          variant="outline"
          colorPalette="red"
          onClick={onFinishWorkout}
          size={{ base: 'md', md: 'sm' }}
          flex={{ base: '1', md: '0' }}
          minW={{ base: 'auto', md: 'auto' }}
          rounded="lg"
        >
          Lopeta treeni
        </Button>
      </HStack>
    </VStack>
  );
}
