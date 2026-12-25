import type { RegionDef, Vec2 } from '../sim/types';
import { levels } from './levels';

const spot = (x: number, y: number): Vec2 => ({ x, y });

/** Where the levels are, in playing order, and the bends of the road that leads to each of them. */
const places: readonly { readonly at: Vec2; readonly via: readonly Vec2[] }[] = [
  {
    at: spot(-5.4, -2.9),
    via: [spot(-17.5, 1.6), spot(-12.5, 0.6), spot(-9.4, -0.6), spot(-8, -2.4)],
  },
  { at: spot(-3.6, 1.7), via: [spot(-3.2, -2.7), spot(-2.9, -0.9), spot(-5.2, 0.2)] },
  { at: spot(0.5, -1.9), via: [spot(-1.4, 1.8), spot(-0.9, 0.4), spot(-1.6, -1.1)] },
  { at: spot(3.6, 1.9), via: [spot(2.5, -2.4), spot(3.4, -1.1), spot(2, 0.3)] },
  { at: spot(7.2, -1.5), via: [spot(5.8, 1.8), spot(6.3, 0.6), spot(5.2, -0.6)] },
];

/** The jungle, whose road leads through every level there is. */
export const jungle: RegionDef = {
  id: 'jungle',
  theme: 'jungle',
  places: levels.flatMap((level, i) => {
    const place = places[i];
    return place ? [{ level, ...place }] : [];
  }),
};
