'use client';

import {
  Box,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Button,
  useDisclosure,
  useBreakpointValue,
  Image,
} from '@chakra-ui/react';
import { ColorModeButton, useColorModeValue } from '@/components/ui/color-mode';
import { Menu as MenuIcon, Download } from 'lucide-react';
import { toaster } from '@/components/ui/toaster-store';
import { exportWorkoutHistory } from '@/lib/accountData';
import { useAuth } from '@/context/AuthContext';
import { WorkoutView } from '@/types';
import { DesktopNav } from '@/components/app-header/AppHeaderNav';
import { AppHeaderMobileDrawer } from '@/components/app-header/AppHeaderMobileDrawer';
import { AppHeaderUserMenu } from '@/components/app-header/AppHeaderUserMenu';

const MOBILE_MENU_ID = 'salisiili-mobiilivalikko';

interface AppHeaderProps {
  activeView: WorkoutView;
  onViewChange: (view: WorkoutView) => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  hasOngoingWorkout?: boolean;
}

export default function AppHeader({
  activeView,
  onViewChange,
  isInstallable,
  onInstall,
  hasOngoingWorkout,
}: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const bgColor = useColorModeValue(
    'rgba(255, 253, 249, 0.9)',
    'rgba(37, 42, 50, 0.92)'
  );
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const drawerDividerColor = useColorModeValue('gray.200', 'gray.600');
  const drawerMutedFg = useColorModeValue('gray.600', 'gray.300');
  const { open, onOpen, onClose } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const iconSize = useBreakpointValue({ base: 24, md: 20 });
  const brandTitleColor = useColorModeValue('blue.700', 'blue.300');

  const handleSignOut = async () => {
    try {
      await signOut();
      onClose();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (!user?.email) return;
    try {
      const count = await exportWorkoutHistory(user.email, format);
      toaster.success({
        title: 'Viety',
        description:
          count === 1
            ? `1 treeni vietiin ${format.toUpperCase()}-tiedostoon.`
            : `${count} treeniä vietiin ${format.toUpperCase()}-tiedostoon.`,
      });
      onClose();
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error
            ? error.message
            : 'Treenihistorian vienti epäonnistui.',
      });
    }
  };

  const handleViewClick = (view: WorkoutView) => {
    onViewChange(view);
    if (isMobile) {
      onClose();
    }
  };

  return (
    <>
      <Box
        as="header"
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        position="sticky"
        top={0}
        zIndex={100}
        backdropFilter="blur(10px)"
        boxShadow="sm"
      >
        <Container maxW="6xl" px={{ base: 3, md: 6 }}>
          <Flex align="center" justify="space-between" py={{ base: 3, md: 4 }}>
            <HStack gap={3} align="center">
              <Box lineHeight={0} flexShrink={0}>
                <Image
                  src="/icons/icon-96x96.png"
                  alt=""
                  width="32px"
                  height="32px"
                  borderRadius="full"
                  display="block"
                />
              </Box>
              <Heading
                as="p"
                size={{ base: 'md', md: 'lg' }}
                color={brandTitleColor}
                lineHeight="shorter"
                display="flex"
                alignItems="center"
              >
                Salisiili
              </Heading>
            </HStack>

            {!isMobile && (
              <HStack gap={4}>
                <DesktopNav
                  activeView={activeView}
                  onViewChange={onViewChange}
                  hasOngoingWorkout={hasOngoingWorkout}
                />

                {isInstallable && (
                  <Button
                    onClick={onInstall}
                    size="sm"
                    colorPalette="blue"
                    variant="outline"
                  >
                    <Download size={16} aria-hidden />
                    Asenna sovellus
                  </Button>
                )}

                <ColorModeButton />

                <AppHeaderUserMenu
                  user={user}
                  onExport={format => void handleExport(format)}
                  onViewChange={onViewChange}
                  onSignOut={handleSignOut}
                />
              </HStack>
            )}

            {isMobile && (
              <IconButton
                onClick={onOpen}
                variant="ghost"
                aria-label="Avaa valikko"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={MOBILE_MENU_ID}
                size="md"
                minH="44px"
                minW="44px"
                me={-1}
              >
                <MenuIcon size={iconSize} aria-hidden />
              </IconButton>
            )}
          </Flex>
        </Container>
      </Box>

      <AppHeaderMobileDrawer
        open={open}
        onClose={onClose}
        user={user}
        activeView={activeView}
        onViewClick={handleViewClick}
        hasOngoingWorkout={hasOngoingWorkout}
        isInstallable={isInstallable}
        onInstall={onInstall}
        onExport={format => void handleExport(format)}
        drawerDividerColor={drawerDividerColor}
        drawerMutedFg={drawerMutedFg}
        menuId={MOBILE_MENU_ID}
        onSignOut={handleSignOut}
      />
    </>
  );
}
