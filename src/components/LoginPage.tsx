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
    } catch (error: any) {
      const errorMessage =
        error.message || 'Kirjautuminen epäonnistui. Yritä uudelleen.';
      setError(errorMessage);
      // Error shown in Alert - no toast to avoid duplicate
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container maxW="md" py={20}>
      <VStack gap={8} align="center">
        <Box textAlign="center">
          <Heading size="2xl" mb={4}>
            Salisiili
          </Heading>
          <Text fontSize="lg" color="gray.600">
            Seuraa treeniäsi ja kehitystäsi salilla
          </Text>
        </Box>

        <Box w="full" maxW="sm">
          {error && (
            <Alert status="error" mb={4} borderRadius="md" title="Error">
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
              bg: 'gray.50',
              borderColor: 'gray.300',
            }}
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>

          <Text fontSize="sm" color="gray.500" textAlign="center" mt={4}>
            Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
          </Text>
        </Box>
      </VStack>
    </Container>
  );
}
