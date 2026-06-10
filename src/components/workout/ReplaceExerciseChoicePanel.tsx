'use client';

import { Box, VStack, HStack, Text, Card } from '@chakra-ui/react';
import { Sparkles, List } from 'lucide-react';

interface ReplaceExerciseChoicePanelProps {
  secondaryTextFg: string;
  accentPurpleHeadingFg: string;
  accentPurpleSoftFg: string;
  accentBlueSoftFg: string;
  weekSummaryTitleFg: string;
  onFetchAISuggestions: () => void;
  onOpenManualSelection: () => void;
}

export function ReplaceExerciseChoicePanel({
  secondaryTextFg,
  accentPurpleHeadingFg,
  accentPurpleSoftFg,
  accentBlueSoftFg,
  weekSummaryTitleFg,
  onFetchAISuggestions,
  onOpenManualSelection,
}: ReplaceExerciseChoicePanelProps) {
  return (
    <VStack gap={4} align="stretch">
      <Text fontSize="sm" color={secondaryTextFg} textAlign="center">
        Miten haluat valita korvaavan liikkeen?
      </Text>

      <VStack gap={3} align="stretch">
        <Card.Root
          variant="outline"
          cursor="pointer"
          onClick={onFetchAISuggestions}
          _hover={{ borderColor: 'purple.300', bg: 'purple.50' }}
        >
          <Card.Body py={4}>
            <HStack gap={3}>
              <Box
                bg="purple.100"
                p={3}
                borderRadius="lg"
                color={accentPurpleSoftFg}
              >
                <Sparkles size={24} />
              </Box>
              <VStack gap={1} align="start" flex="1">
                <Text fontWeight="semibold" color={accentPurpleHeadingFg}>
                  🤖 Käytä tekoälyä
                </Text>
                <Text fontSize="sm" color={secondaryTextFg}>
                  AI ehdottaa sopivia vaihtoehtoja lihasryhmien ja välineiden
                  perusteella
                </Text>
              </VStack>
            </HStack>
          </Card.Body>
        </Card.Root>

        <Card.Root
          variant="outline"
          cursor="pointer"
          onClick={onOpenManualSelection}
          _hover={{ borderColor: 'blue.300', bg: 'blue.50' }}
        >
          <Card.Body py={4}>
            <HStack gap={3}>
              <Box
                bg="blue.100"
                p={3}
                borderRadius="lg"
                color={accentBlueSoftFg}
              >
                <List size={24} />
              </Box>
              <VStack gap={1} align="start" flex="1">
                <Text fontWeight="semibold" color={weekSummaryTitleFg}>
                  📋 Valitse itse
                </Text>
                <Text fontSize="sm" color={secondaryTextFg}>
                  Selaa kaikkia liikkeitä ja valitse haluamasi
                </Text>
              </VStack>
            </HStack>
          </Card.Body>
        </Card.Root>
      </VStack>
    </VStack>
  );
}
