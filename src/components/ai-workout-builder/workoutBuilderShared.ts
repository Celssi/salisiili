import type { CSSProperties } from 'react';
import { UserGoals } from '@/lib/vertexai';

export const SELECT_STYLE: CSSProperties = {
  padding: '8px 12px',
  paddingRight: '48px',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  width: '100%',
  fontSize: '14px',
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
  backgroundPosition: 'right 12px center',
  backgroundRepeat: 'no-repeat',
  backgroundSize: '16px',
};

export interface StepProps {
  userGoals: UserGoals;
  onGoalChange: (
    field: keyof UserGoals,
    value: UserGoals[keyof UserGoals] | string
  ) => void;
}

export function toggleArrayItem<T extends string>(
  items: T[] | undefined,
  item: T,
  checked: boolean
): T[] {
  const current = items || [];
  return checked ? [...current, item] : current.filter(entry => entry !== item);
}

export const PRIMARY_GOAL_OPTIONS = [
  { id: 'strength', label: 'Voiman kehittäminen' },
  { id: 'muscle_gain', label: 'Lihasmassan kasvattaminen' },
  { id: 'endurance', label: 'Kestävyyden parantaminen' },
  { id: 'weight_loss', label: 'Painonpudotus' },
] as const;

export const EQUIPMENT_OPTIONS = [
  { id: 'dumbbells', label: 'Käsipainot' },
  { id: 'barbells', label: 'Tangot' },
  { id: 'machines', label: 'Laitteet' },
  { id: 'cables', label: 'Taljat' },
  { id: 'bodyweight', label: 'Oma keho' },
] as const;

export const GOAL_LABELS: Record<string, string> = {
  strength: 'Voima',
  muscle_gain: 'Lihasmassa',
  endurance: 'Kestävyys',
  weight_loss: 'Painonpudotus',
};

export const EQUIP_LABELS: Record<string, string> = {
  dumbbells: 'Käsipainot',
  barbells: 'Tangot',
  machines: 'Laitteet',
  cables: 'Taljat',
  bodyweight: 'Oma keho',
};
