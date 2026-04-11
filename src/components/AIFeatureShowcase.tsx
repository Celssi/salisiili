'use client';

import {
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Icon,
  SimpleGrid,
} from '@chakra-ui/react';
import { Alert } from '@/components/ui/alert';
import { BRAND_THEME_COLOR } from '@/lib/brand';
import {
  Brain,
  Target,
  Calendar,
  TrendingUp,
  MessageCircle,
  Edit,
  Zap,
  CheckCircle,
  Clock,
  BarChart,
} from 'lucide-react';

export default function AIFeatureShowcase() {
  return (
    <Card.Root>
      <Card.Header>
        <HStack>
          <Brain size={24} color={BRAND_THEME_COLOR} />
          <Heading size="md">AI-ominaisuudet</Heading>
        </HStack>
      </Card.Header>
      <Card.Body>
        <VStack gap={6} align="stretch">
          <Alert status="info" title="Info">
            <Text fontSize="sm">
              Tekoäly on nyt integroitu harjoitussovellukseesi! Alla näet kaikki
              uudet älykkäät ominaisuudet.
            </Text>
          </Alert>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            {/* AI Workout Builder */}
            <Card.Root size="sm" borderColor="blue.200" borderWidth={1}>
              <Card.Body>
                <VStack gap={3} align="start">
                  <HStack>
                    <Icon as={Target} color="blue.500" />
                    <Heading size="sm">AI Ohjelmaluoja</Heading>
                  </HStack>
                  <Text fontSize="sm" color="gray.600">
                    Luo henkilökohtainen harjoitusohjelma tavoitteidesi
                    perusteella
                  </Text>
                  <VStack gap={1} fontSize="xs" align="start">
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Analyysoi kuntotasosi ja tavoitteesi</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Valitsee sopivat liikkeet ja painot</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Huomioi välineet ja rajoitteet</Text>
                    </HStack>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>

            {/* Weekly Check-in */}
            <Card.Root size="sm" borderColor="green.200" borderWidth={1}>
              <Card.Body>
                <VStack gap={3} align="start">
                  <HStack>
                    <Icon as={MessageCircle} color="green.500" />
                    <Heading size="sm">AI-tarkistus</Heading>
                  </HStack>
                  <Text fontSize="sm" color="gray.600">
                    AI kysyy viikoittain kuulumisia ja päivittää ohjelmaasi
                  </Text>
                  <VStack gap={1} fontSize="xs" align="start">
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Arvio vaikeustasosta ja tyytyväisyydestä</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Automaattiset painojen säädöt</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Motivoivat viestit ja vinkit</Text>
                    </HStack>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>

            {/* Inactivity Detection */}
            <Card.Root size="sm" borderColor="orange.200" borderWidth={1}>
              <Card.Body>
                <VStack gap={3} align="start">
                  <HStack>
                    <Icon as={Clock} color="orange.500" />
                    <Heading size="sm">Taukotunnistus</Heading>
                  </HStack>
                  <Text fontSize="sm" color="gray.600">
                    Tunnistaa harjoitustauot ja ehdottaa painojen kevennystä
                  </Text>
                  <VStack gap={1} fontSize="xs" align="start">
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Automaattinen 7+ päivän taukojen tunnistus</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Turvallinen paluu harjoitteluun</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Vammojen ehkäisy</Text>
                    </HStack>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>

            {/* Manual Template Editor */}
            <Card.Root size="sm" borderColor="purple.200" borderWidth={1}>
              <Card.Body>
                <VStack gap={3} align="start">
                  <HStack>
                    <Icon as={Edit} color="purple.500" />
                    <Heading size="sm">Manuaalinen muokkaus</Heading>
                  </HStack>
                  <Text fontSize="sm" color="gray.600">
                    Muokkaa AI:n luomia ohjelmia täysin vapaasti
                  </Text>
                  <VStack gap={1} fontSize="xs" align="start">
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Lisää, poista tai vaihda liikkeitä</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Säädä sarjoja, toistoja ja painoja</Text>
                    </HStack>
                    <HStack>
                      <CheckCircle size={16} color="green" />
                      <Text>Muokkaa lepotaikoja</Text>
                    </HStack>
                  </VStack>
                </VStack>
              </Card.Body>
            </Card.Root>
          </SimpleGrid>

          <Card.Root bg="blue.50" borderColor="blue.200" borderWidth={1}>
            <Card.Body>
              <VStack gap={3} align="start">
                <HStack>
                  <Icon as={Zap} color="blue.500" />
                  <Heading size="sm">Älykkäät suositukset</Heading>
                </HStack>
                <Text fontSize="sm">
                  AI oppii jatkuvasti harjoittelustasi ja antaa henkilökohtaisia
                  suosituksia:
                </Text>
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={3} width="100%">
                  <HStack fontSize="xs">
                    <Icon as={TrendingUp} color="green.500" />
                    <Text>Painojen progressio</Text>
                  </HStack>
                  <HStack fontSize="xs">
                    <Icon as={BarChart} color="blue.500" />
                    <Text>Liike-vaihtelut</Text>
                  </HStack>
                  <HStack fontSize="xs">
                    <Icon as={Calendar} color="purple.500" />
                    <Text>Aikataulutukset</Text>
                  </HStack>
                </SimpleGrid>
              </VStack>
            </Card.Body>
          </Card.Root>
        </VStack>
      </Card.Body>
    </Card.Root>
  );
}
