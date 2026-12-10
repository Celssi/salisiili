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
  VStack,
  Text,
  useBreakpointValue,
  Image,
} from '@chakra-ui/react';
import { useColorModeValue } from '@/components/ui/color-mode';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';
import {
  DrawerRoot,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Avatar } from '@/components/ui/avatar';
import { ColorModeButton } from '@/components/ui/color-mode';
import { LogOut, Menu as MenuIcon, Download } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { WorkoutView } from '@/types';
import {
  DesktopNav,
  MobileNavLinks,
} from '@/components/app-header/AppHeaderNav';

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

                <MenuRoot>
                  <MenuTrigger asChild>
                    <IconButton
                      variant="ghost"
                      aria-label="Käyttäjävalikko"
                      minW="44px"
                      minH="44px"
                      borderRadius="full"
                    >
                      <Avatar
                        size="sm"
                        name={user?.displayName || ''}
                        src={user?.photoURL || undefined}
                      />
                    </IconButton>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem value="user-info" fontSize="sm">
                      {user?.displayName || user?.email}
                    </MenuItem>
                    <MenuItem
                      value="logout"
                      onClick={handleSignOut}
                      fontSize="sm"
                    >
                      <LogOut size={16} style={{ marginRight: '8px' }} />
                      Kirjaudu ulos
                    </MenuItem>
                  </MenuContent>
                </MenuRoot>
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

      <DrawerRoot
        open={open}
        placement="end"
        onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
        ids={{ content: MOBILE_MENU_ID }}
      >
        <DrawerContent>
          <DrawerHeader borderBottomWidth="1px">
            <DrawerTitle>Valikko</DrawerTitle>
            <DrawerCloseTrigger aria-label="Sulje valikko" />
            <VStack align="start" gap={2}>
              <HStack gap={3}>
                <Avatar
                  size="sm"
                  name={user?.displayName || ''}
                  src={user?.photoURL || undefined}
                />
                <VStack align="start" gap={0}>
                  <Text fontSize="sm" fontWeight="medium">
                    {user?.displayName || 'Käyttäjä'}
                  </Text>
                  <Text fontSize="xs" color={drawerMutedFg}>
                    {user?.email}
                  </Text>
                </VStack>
              </HStack>
            </VStack>
          </DrawerHeader>
          <DrawerBody pt={6}>
            <VStack align="start" gap={4} w="full">
              <Text
                fontSize="sm"
                fontWeight="semibold"
                color={drawerMutedFg}
                textTransform="uppercase"
              >
                Navigointi
              </Text>

              <MobileNavLinks
                activeView={activeView}
                onViewClick={handleViewClick}
                hasOngoingWorkout={hasOngoingWorkout}
              />

              {isInstallable && (
                <Button
                  onClick={() => {
                    onInstall?.();
                    onClose();
                  }}
                  w="full"
                  justifyContent="flex-start"
                  size="lg"
                  minH="44px"
                  colorPalette="blue"
                  variant="outline"
                  mt={4}
                >
                  <Download size={16} aria-hidden />
                  Asenna sovellus
                </Button>
              )}

              <HStack w="full" justify="space-between" align="center" pt={2}>
                <Text fontSize="sm" color={drawerMutedFg}>
                  Ulkoasu
                </Text>
                <ColorModeButton />
              </HStack>

              <Box
                borderTop="1px"
                borderColor={drawerDividerColor}
                w="full"
                pt={4}
                mt={6}
              >
                <Button
                  variant="ghost"
                  onClick={handleSignOut}
                  w="full"
                  justifyContent="flex-start"
                  size="lg"
                  minH="44px"
                  colorPalette="red"
                >
                  <LogOut size={16} aria-hidden />
                  Kirjaudu ulos
                </Button>
              </Box>
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </DrawerRoot>
    </>
  );
}
