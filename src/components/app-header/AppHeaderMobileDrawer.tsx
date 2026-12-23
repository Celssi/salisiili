'use client';

import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react';
import { Download, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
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
import { MobileNavLinks } from '@/components/app-header/AppHeaderNav';
import type { WorkoutView } from '@/types';

export function AppHeaderMobileDrawer({
  open,
  onClose,
  user,
  activeView,
  onViewClick,
  hasOngoingWorkout,
  isInstallable,
  onInstall,
  onExport,
  drawerDividerColor,
  drawerMutedFg,
  menuId,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  user: User | null;
  activeView: WorkoutView;
  onViewClick: (view: WorkoutView) => void;
  hasOngoingWorkout?: boolean;
  isInstallable?: boolean;
  onInstall?: () => void;
  onExport: (format: 'csv' | 'json') => void;
  drawerDividerColor: string;
  drawerMutedFg: string;
  menuId: string;
  onSignOut: () => void;
}) {
  return (
    <DrawerRoot
      open={open}
      placement="end"
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
      ids={{ content: menuId }}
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
              onViewClick={onViewClick}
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

            <Button
              onClick={() => onExport('csv')}
              w="full"
              justifyContent="flex-start"
              size="lg"
              minH="44px"
              variant="outline"
            >
              Vie treenit CSV
            </Button>
            <Button
              onClick={() => onExport('json')}
              w="full"
              justifyContent="flex-start"
              size="lg"
              minH="44px"
              variant="outline"
            >
              Vie treenit JSON
            </Button>
            <Button
              onClick={() => onViewClick('profile')}
              w="full"
              justifyContent="flex-start"
              size="lg"
              minH="44px"
              variant="ghost"
            >
              Tili ja tietojen poisto
            </Button>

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
                onClick={onSignOut}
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
  );
}
