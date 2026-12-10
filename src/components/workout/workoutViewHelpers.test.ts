import { describe, expect, it } from 'vitest';
import {
  restTimerReducer,
  type RestTimerState,
} from '@/components/workout/workoutViewHelpers';
import { DEFAULT_REST_SECONDS, REST_ADJUST_STEP_SECONDS } from '@/lib/restTime';

const initial: RestTimerState = {
  seconds: 0,
  isResting: false,
  restDuration: DEFAULT_REST_SECONDS,
};

describe('restTimerReducer', () => {
  it('starts a countdown with the given seconds', () => {
    const next = restTimerReducer(initial, { type: 'start', seconds: 120 });
    expect(next).toEqual({
      seconds: 120,
      isResting: true,
      restDuration: 120,
    });
  });

  it('ticks down and stops at zero', () => {
    let state: RestTimerState = {
      seconds: 2,
      isResting: true,
      restDuration: 2,
    };
    state = restTimerReducer(state, { type: 'tick' });
    expect(state.seconds).toBe(1);
    expect(state.isResting).toBe(true);
    state = restTimerReducer(state, { type: 'tick' });
    expect(state.seconds).toBe(0);
    expect(state.isResting).toBe(false);
  });

  it('stops the countdown without clearing the rest duration', () => {
    const started = restTimerReducer(initial, {
      type: 'start',
      seconds: 90,
    });
    const stopped = restTimerReducer(
      { ...started, seconds: 40 },
      { type: 'stop' }
    );
    expect(stopped.isResting).toBe(false);
    expect(stopped.restDuration).toBe(90);
  });

  it('sets the rest duration without starting a countdown', () => {
    const next = restTimerReducer(initial, {
      type: 'setRestDuration',
      seconds: 180,
    });
    expect(next).toEqual({ ...initial, restDuration: 180 });
    expect(next.isResting).toBe(false);
    expect(next.seconds).toBe(0);
  });

  it('adjusts the rest duration by a step', () => {
    const next = restTimerReducer(
      { ...initial, restDuration: 90 },
      { type: 'adjust', deltaSeconds: REST_ADJUST_STEP_SECONDS }
    );
    expect(next.restDuration).toBe(105);
    expect(next.isResting).toBe(false);
  });

  it('applies the adjustment to a running timer immediately', () => {
    const running: RestTimerState = {
      seconds: 100,
      isResting: true,
      restDuration: 120,
    };
    const shortened = restTimerReducer(running, {
      type: 'adjust',
      deltaSeconds: -REST_ADJUST_STEP_SECONDS,
    });
    expect(shortened.seconds).toBe(105);
    expect(shortened.restDuration).toBe(105);
    expect(shortened.isResting).toBe(true);
  });

  it('clamps the rest duration at the lower bound', () => {
    let state: RestTimerState = { ...initial, restDuration: 15 };
    state = restTimerReducer(state, {
      type: 'adjust',
      deltaSeconds: -REST_ADJUST_STEP_SECONDS,
    });
    expect(state.restDuration).toBe(15);
  });

  it('resets the countdown but keeps the rest duration', () => {
    const started = restTimerReducer(initial, {
      type: 'start',
      seconds: 60,
    });
    const reset = restTimerReducer(started, { type: 'reset' });
    expect(reset).toEqual({
      seconds: 0,
      isResting: false,
      restDuration: 60,
    });
  });
});
