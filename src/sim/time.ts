/** Seconds of game time per step. */
export const STEP_SECONDS = 1 / 60;

/** The nearest whole number of steps to a length of game time. */
export function toSteps(seconds: number): number {
  return Math.round(seconds / STEP_SECONDS);
}
