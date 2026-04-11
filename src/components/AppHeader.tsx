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
    'rgba(255, 255, 255, 0.88)',
    'rgba(37, 42, 50, 0.92)'
  );
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const drawerDividerColor = useColorModeValue('gray.200', 'gray.600');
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
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        position="sticky"
        top={0}
        zIndex={100}
        backdropFilter="blur(10px)"
        boxShadow="sm"
      >
        <Container maxW="6xl">
          <Flex align="center" justify="space-between" py={{ base: 3, md: 4 }}>
            <HStack gap={3} align="center">
              <Box lineHeight={0} flexShrink={0}>
                <Image
                  src="/icons/icon-96x96.png"
                  alt="Salisiili App Icon"
                  width="32px"
                  height="32px"
                  borderRadius="full"
                  display="block"
                />
              </Box>
              <Heading
                size={{ base: 'md', md: 'lg' }}
                color={brandTitleColor}
                lineHeight="shorter"
                display="flex"
                alignItems="center"
              >
                Salisiili
              </Heading>
            </HStack>

            {/* Desktop Navigation */}
            {!isMobile && (
              <HStack gap={4}>
                <HStack gap={2}>
                  <Button
                    size="sm"
                    variant={activeView === 'current' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('current')}
                    position="relative"
                  >
                    Treeni
                    {hasOngoingWorkout && (
                      <Box
                        position="absolute"
                        top="2px"
                        right="2px"
                        bg="orange.400"
                        color="white"
                        borderRadius="full"
                        width="8px"
                        height="8px"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                      />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant={activeView === 'calendar' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('calendar')}
                  >
                    Kalenteri
                  </Button>
                  <Button
                    size="sm"
                    variant={activeView === 'stats' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('stats')}
                  >
                    Tilastot
                  </Button>
                  <Button
                    size="sm"
                    variant={activeView === 'history' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('history')}
                  >
                    Historia
                  </Button>
                  <Button
                    size="sm"
                    variant={activeView === 'exercises' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('exercises')}
                  >
                    Liikkeet
                  </Button>
                  <Button
                    size="sm"
                    variant={activeView === 'profile' ? 'solid' : 'ghost'}
                    colorPalette="blue"
                    onClick={() => onViewChange('profile')}
                  >
                    Profiili
                  </Button>
                </HStack>

                {isInstallable && (
                  <Button
                    onClick={onInstall}
                    size="sm"
                    colorPalette="blue"
                    variant="outline"
                  >
                    <Download size={16} />
                    Asenna Sovellus
                  </Button>
                )}

                <ColorModeButton />

                <MenuRoot>
                  <MenuTrigger asChild>
                    <IconButton variant="ghost" aria-label="User menu">
                      <Avatar
                        size="sm"
                        name={user?.displayName || ''}
                        src={user?.photoURL || ''}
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
                      Kirjaudu Ulos
                    </MenuItem>
                  </MenuContent>
                </MenuRoot>
              </HStack>
            )}

            {/* Mobile Navigation */}
            {isMobile && (
              <IconButton
                onClick={onOpen}
                variant="ghost"
                aria-label="Open menu"
                size={{ base: 'md', md: 'sm' }}
                minH={{ base: '40px', md: 'auto' }}
                minW={{ base: '40px', md: 'auto' }}
              >
                <MenuIcon size={iconSize} />
              </IconButton>
            )}
          </Flex>
        </Container>
      </Box>

      {/* Mobile Drawer Menu */}
      <DrawerRoot
        open={open}
        placement="end"
        onOpenChange={({ open }) => !open && onClose()}
      >
        <DrawerContent>
          <DrawerHeader borderBottomWidth="1px">
            <DrawerTitle>Valikko</DrawerTitle>
            <DrawerCloseTrigger />
            <VStack align="start" gap={2}>
              <HStack gap={3}>
                <Avatar
                  size="sm"
                  name={user?.displayName || ''}
                  src={user?.photoURL || ''}
                />
                <VStack align="start" gap={0}>
                  <Text fontSize="sm" fontWeight="medium">
                    {user?.displayName || 'Käyttäjä'}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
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
                color="gray.500"
                textTransform="uppercase"
              >
                Navigointi
              </Text>

              <Button
                variant={activeView === 'current' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'current' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('current')}
                size="md"
                position="relative"
              >
                🏋️ Treeni
                {hasOngoingWorkout && (
                  <Box
                    position="absolute"
                    top="50%"
                    right="12px"
                    transform="translateY(-50%)"
                    bg="orange.400"
                    color="white"
                    borderRadius="full"
                    width="8px"
                    height="8px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  />
                )}
              </Button>

              <Button
                variant={activeView === 'calendar' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'calendar' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('calendar')}
                size="md"
              >
                📅 Kalenteri
              </Button>

              <Button
                variant={activeView === 'stats' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'stats' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('stats')}
                size="md"
              >
                📊 Tilastot
              </Button>

              <Button
                variant={activeView === 'history' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'history' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('history')}
                size="md"
              >
                📜 Historia
              </Button>

              <Button
                variant={activeView === 'exercises' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'exercises' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('exercises')}
                size="md"
              >
                💪 Liikkeet
              </Button>

              <Button
                variant={activeView === 'profile' ? 'solid' : 'ghost'}
                colorPalette={activeView === 'profile' ? 'blue' : 'gray'}
                justifyContent="flex-start"
                w="full"
                onClick={() => handleViewClick('profile')}
                size="md"
              >
                ⚙️ Profiili
              </Button>

              {isInstallable && (
                <Button
                  onClick={() => {
                    onInstall?.();
                    onClose();
                  }}
                  w="full"
                  justifyContent="flex-start"
                  size="md"
                  colorPalette="blue"
                  variant="outline"
                  mt={4}
                >
                  <Download size={16} />
                  Asenna Sovellus
                </Button>
              )}

              <HStack w="full" justify="space-between" align="center" pt={2}>
                <Text fontSize="sm" color="gray.500">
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
                  size="md"
                  colorPalette="red"
                >
                  <LogOut size={16} />
                  Kirjaudu Ulos
                </Button>
              </Box>
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </DrawerRoot>
    </>
  );
}
