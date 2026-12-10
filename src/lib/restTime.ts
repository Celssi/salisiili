/** Rest-time defaults and adjustments for a workout session. */

export const DEFAULT_REST_SECONDS = 90;
export const MIN_REST_SECONDS = 15;
export const REST_ADJUST_STEP_SECONDS = 15;

/**
 * Seconds to rest after completing a set.
 *
 * Returns null when the set was the last one for the exercise, so the rest
 * timer is not started. Otherwise uses the program's rest time, falling back
 * to {@link DEFAULT_REST_SECONDS} when the value is missing or not a
 * positive number.
 */
export function restSecondsAfterSet({
  restTime,
  isLastSet,
}: {
  restTime?: number | null;
  isLastSet: boolean;
}): number | null {
  if (isLastSet) return null;

  if (
    typeof restTime !== 'number' ||
    !Number.isFinite(restTime) ||
    restTime <= 0
  ) {
    return DEFAULT_REST_SECONDS;
  }

  return restTime;
}

/**
 * New rest duration after a +/- adjustment, in {@link REST_ADJUST_STEP_SECONDS}
 * steps with a lower bound of {@link MIN_REST_SECONDS} and no upper bound.
 */
export function adjustRestSeconds(
  currentSeconds: number,
  deltaSeconds: number
): number {
  return Math.max(MIN_REST_SECONDS, currentSeconds + deltaSeconds);
}

/**
 * Looks up the configured rest time of the template a workout was started
 * from. Templates are keyed by id, or by index when they have no id
 * (`template-<index>`), matching the keys used elsewhere. Returns
 * undefined when no template matches.
 */
export function findTemplateRestSeconds(
  templates:
    | ReadonlyArray<
        { id?: string; restTime?: number | null } | null | undefined
      >
    | null
    | undefined,
  templateId: string | null | undefined
): number | null | undefined {
  if (!templates || !templateId) return undefined;

  for (let index = 0; index < templates.length; index++) {
    const template = templates[index];
    if (!template) continue;
    const key = template.id || `template-${index}`;
    if (key === templateId) return template.restTime;
  }

  return undefined;
}
