'use client';

import { IconButton } from '@chakra-ui/react';
import { LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';
import { Avatar } from '@/components/ui/avatar';
import type { WorkoutView } from '@/types';

export function AppHeaderUserMenu({
  user,
  onExport,
  onViewChange,
  onSignOut,
}: {
  user: User | null;
  onExport: (format: 'csv' | 'json') => void;
  onViewChange: (view: WorkoutView) => void;
  onSignOut: () => void;
}) {
  return (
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
          value="export-csv"
          onClick={() => onExport('csv')}
          fontSize="sm"
        >
          Vie treenit CSV
        </MenuItem>
        <MenuItem
          value="export-json"
          onClick={() => onExport('json')}
          fontSize="sm"
        >
          Vie treenit JSON
        </MenuItem>
        <MenuItem
          value="profile-data"
          onClick={() => onViewChange('profile')}
          fontSize="sm"
        >
          Tili ja tietojen poisto
        </MenuItem>
        <MenuItem value="logout" onClick={onSignOut} fontSize="sm">
          <LogOut size={16} style={{ marginRight: '8px' }} />
          Kirjaudu ulos
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
}
