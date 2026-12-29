import { type Sculpt, type Tube, v } from './sculpt';
import { both } from './theropod';

interface Sail {
  /** The colours from its back up. */
  readonly bands: readonly number[];
  /** How many fields of skin there are between the spines. */
  readonly fields: number;
  /** Its height, at places from 0 at the back to 1 at the front. */
  readonly high: (along: number) => number;
  /** What is left of the height at the edge of each spine, for a torn one. */
  readonly edge?: (spine: number) => number;
  readonly spine: readonly [color: number, tip: number];
}

/** Skin between long spines along the back. */
export function addSail(
  to: Sculpt,
  tube: Tube,
  { bands, fields, high, edge = () => 1, spine }: Sail,
): void {
  const at = (i: number, share: number) => {
    const along = i / fields;
    const left = share === 1 ? edge(i) : 1;
    const lean = (along - 0.5) * 0.12 * share;
    return tube.at(0.02 + 0.96 * along, 0, -0.03).add(v(lean, high(along) * share * left, 0));
  };
  for (let i = 0; i < fields; i++) {
    bands.forEach((color, k) => {
      const [low, top] = [k / bands.length, (k + 1) / bands.length];
      for (const side of both) {
        const out = v(0, 0, side * 0.012);
        const [a, b, c, d] = [at(i, low), at(i + 1, low), at(i, top), at(i + 1, top)].map(
          (corner) => corner.add(out),
        );
        if (a && b && c && d) to.tri(a, b, c, color, out).tri(b, c, d, color, out);
      }
    });
  }
  for (let i = 0; i <= fields; i++)
    to.spike(at(i, 0), at(i, 1).add(v(0, 0.03, 0)), 0.04, ...spine, 4);
}
