import { describe, expect, it } from 'vitest';
import {
  daysLabel,
  exercisesLabel,
  setsLabel,
  weeksLabel,
  workoutsLabel,
} from './finnishPlural';

describe('finnish plural labels', () => {
  it('singular for 1', () => {
    expect(exercisesLabel(1)).toBe('1 liike');
    expect(setsLabel(1)).toBe('1 sarja');
    expect(workoutsLabel(1)).toBe('1 treeni');
    expect(daysLabel(1)).toBe('1 päivä');
    expect(weeksLabel(1)).toBe('1 viikko');
  });
  it('partitive otherwise', () => {
    expect(exercisesLabel(0)).toBe('0 liikettä');
    expect(setsLabel(44)).toBe('44 sarjaa');
    expect(workoutsLabel(2)).toBe('2 treeniä');
    expect(daysLabel(3)).toBe('3 päivää');
  });
});
