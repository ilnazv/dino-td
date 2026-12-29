import { rand } from '../noise';
import type { Sculpt, Tube } from './sculpt';

/** Colours of a coat, and that of its tips. */
export interface CoatColors {
  readonly colors: readonly number[];
  readonly tip: number;
}

/** Rows of feathers or tufts of fur over a round shape, which lie back. */
export function coat(
  to: Sculpt,
  tube: Tube,
  { colors, tip }: CoatColors,
  {
    from = 0.05,
    until = 0.95,
    rows = 7,
    /** How far down both sides, as an angle from the back. */
    reach = 2,
    long = 0.12,
    wide = 0.1,
    /** How much they stand up. */
    lift = 0.25,
    /** How many on each side of the back. */
    across = 3,
    seed = 1,
  } = {},
): void {
  for (let row = 0; row < rows; row++) {
    const t = from + ((until - from) * row) / Math.max(1, rows - 1);
    const back = tube.along(t);
    if (back.x > 0) back.negate();
    for (let k = -across; k <= across; k++) {
      const angle = ((k + (row % 2) / 2) / (across + 0.5)) * reach;
      const out = tube.out(t, angle);
      const start = tube.at(t, angle, -0.015);
      const length = long * (0.75 + 0.5 * rand(row, k + 9, seed));
      const end = start
        .clone()
        .addScaledVector(back, length)
        .addScaledVector(out, length * (lift + 0.2 * rand(k + 9, row, seed)));
      const color = colors[(row * 3 + k + 20) % colors.length] ?? tip;
      to.leaf(start, end, back.clone().cross(out), wide, color, tip, 0.2, 0.45);
    }
  }
}
