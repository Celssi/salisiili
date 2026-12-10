import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REST_SECONDS,
  MIN_REST_SECONDS,
  REST_ADJUST_STEP_SECONDS,
  adjustRestSeconds,
  findTemplateRestSeconds,
  restSecondsAfterSet,
} from '@/lib/restTime';

describe('restSecondsAfterSet', () => {
  it('uses the program rest time when set', () => {
    expect(restSecondsAfterSet({ restTime: 120, isLastSet: false })).toBe(120);
  });

  it('falls back to the default when the value is missing or invalid', () => {
    expect(restSecondsAfterSet({ restTime: undefined, isLastSet: false })).toBe(
      DEFAULT_REST_SECONDS
    );
    expect(restSecondsAfterSet({ restTime: null, isLastSet: false })).toBe(
      DEFAULT_REST_SECONDS
    );
    expect(restSecondsAfterSet({ restTime: 0, isLastSet: false })).toBe(
      DEFAULT_REST_SECONDS
    );
    expect(restSecondsAfterSet({ restTime: -5, isLastSet: false })).toBe(
      DEFAULT_REST_SECONDS
    );
    expect(
      restSecondsAfterSet({ restTime: Number.NaN, isLastSet: false })
    ).toBe(DEFAULT_REST_SECONDS);
  });

  it('skips the rest after the last set of a movement', () => {
    expect(restSecondsAfterSet({ restTime: 120, isLastSet: true })).toBeNull();
    expect(
      restSecondsAfterSet({ restTime: undefined, isLastSet: true })
    ).toBeNull();
  });
});

describe('adjustRestSeconds', () => {
  it('adds and subtracts one step', () => {
    expect(adjustRestSeconds(90, REST_ADJUST_STEP_SECONDS)).toBe(105);
    expect(adjustRestSeconds(90, -REST_ADJUST_STEP_SECONDS)).toBe(75);
  });

  it('never goes below the lower bound', () => {
    expect(adjustRestSeconds(15, -REST_ADJUST_STEP_SECONDS)).toBe(
      MIN_REST_SECONDS
    );
    expect(adjustRestSeconds(20, -REST_ADJUST_STEP_SECONDS)).toBe(
      MIN_REST_SECONDS
    );
  });
});

describe('findTemplateRestSeconds', () => {
  const templates = [
    { id: 'a', restTime: 60 },
    { id: 'b', restTime: 180 },
    { restTime: 90 },
  ];

  it('finds a template by id', () => {
    expect(findTemplateRestSeconds(templates, 'b')).toBe(180);
  });

  it('finds a template by index key when it has no id', () => {
    expect(findTemplateRestSeconds(templates, 'template-2')).toBe(90);
  });

  it('returns undefined when the template is missing', () => {
    expect(findTemplateRestSeconds(templates, 'c')).toBeUndefined();
    expect(findTemplateRestSeconds(templates, undefined)).toBeUndefined();
    expect(findTemplateRestSeconds(templates, null)).toBeUndefined();
    expect(findTemplateRestSeconds(null, 'a')).toBeUndefined();
  });

  it('returns undefined restTime when the template has none', () => {
    expect(findTemplateRestSeconds([{ id: 'x' }], 'x')).toBeUndefined();
  });
});
