/** A place on the page, in pixels. */
export interface Place {
  readonly clientX: number;
  readonly clientY: number;
}

/** `value`, or the end of the range that is nearest to it. If nothing fits, `min` wins. */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
