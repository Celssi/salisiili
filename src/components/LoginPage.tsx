'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Alert } from '@/components/ui/alert';
import { toaster } from '@/components/ui/toaster-store';
import { notificationService } from '@/lib/notificationService';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import Image from 'next/image';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();
  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await signInWithGoogle();
      notificationService.loginSuccess();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error && error.message
          ? error.message
          : 'Kirjautuminen epäonnistui. Yritä uudelleen.';
      setError(errorMessage);
      // Error shown in Alert - no toast to avoid duplicate
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container
      as="main"
      maxW="md"
      py={{ base: 12, md: 20 }}
      px={{ base: 3, md: 6 }}
    >
      <VStack gap={8} align="center">
        <Box textAlign="center">
          <Box asChild mx="auto" mb={5} borderRadius="22%" boxShadow="sm">
            <Image
              priority
              src="/icons/icon-192x192.png"
              width={96}
              height={96}
              alt="Salisiili-siili"
            />
          </Box>
          <Heading as="h1" size="2xl" mb={4}>
            Salisiili
          </Heading>
          <Text fontSize="lg" color="fg.muted">
            Seuraa treeniäsi ja kehitystäsi salilla
          </Text>
        </Box>

        <Box w="full" maxW="sm">
          {error && (
            <Alert status="error" mb={4} borderRadius="md" title="Virhe">
              {error}
            </Alert>
          )}

          <Button
            w="full"
            size="lg"
            onClick={handleGoogleSignIn}
            loading={isLoading}
            loadingText="Kirjaudutaan sisään..."
            variant="outline"
            borderWidth={2}
            _hover={{
              bg: 'bg.subtle',
              borderColor: 'border.emphasized',
            }}
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>

          <Text fontSize="sm" color="fg.muted" textAlign="center" mt={4}>
            Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
          </Text>
        </Box>
      </VStack>
    </Container>
  );
}
