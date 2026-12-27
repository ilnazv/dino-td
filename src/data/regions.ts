import type { LevelDef, PlaceDef, RegionDef, Vec2 } from '../sim/types';
import { levels } from './levels';

export const spot = (x: number, y: number): Vec2 => ({ x, y });

/** A spot for a level along the road, and the bends of the road that leads to it. */
export interface Spot {
  readonly at: Vec2;
  readonly via: readonly Vec2[];
}

export const jungleSpots: readonly Spot[] = [
  // From the village to the right,
  { at: spot(-4.5, -5.6), via: [spot(-7.6, -5.9)] },
  { at: spot(0.6, -5.2), via: [spot(-2, -5.8)] },
  { at: spot(5.7, -5.6), via: [spot(3.2, -5.1)] },
  // back to the left,
  { at: spot(7.9, -1.4), via: [spot(8.7, -5.5), spot(10.9, -4.2), spot(10.6, -2.2)] },
  { at: spot(2.8, -1.8), via: [spot(5.4, -1.2)] },
  { at: spot(-2.4, -1.4), via: [spot(0.2, -1.9)] },
  { at: spot(-7.6, -1.6), via: [spot(-5, -1.1)] },
  // and to the right again.
  { at: spot(-6.6, 2.6), via: [spot(-10.3, -1.2), spot(-11.2, 0.6), spot(-9.6, 2.4)] },
  { at: spot(-0.6, 2.2), via: [spot(-3.6, 2.8)] },
  { at: spot(5.6, 2.5), via: [spot(2.4, 1.9)] },
];

/** Spreads levels over the whole road, from the first spot to the last. The road goes past the spots between them. */
export function placesFor(all: readonly LevelDef[], spots: readonly Spot[]): readonly PlaceDef[] {
  let reached = 0;
  return all.flatMap((level, i) => {
    const end = all.length > 1 ? Math.round((i * (spots.length - 1)) / (all.length - 1)) : 0;
    const passed = spots.slice(reached, end + 1);
    reached = end + 1;
    const last = passed.at(-1);
    if (!last) return [];
    const via = passed.flatMap((each) => (each === last ? each.via : [...each.via, each.at]));
    return [{ level, at: last.at, via }];
  });
}

/** The first world. Its road goes on to the river, once players can reach that. */
export const jungle: RegionDef = {
  id: 'jungle',
  name: 'The Jungle',
  theme: 'jungle',
  home: spot(-9.6, -4.6),
  places: placesFor(levels, jungleSpots),
  goesOn: [spot(8.4, 3), spot(11.5, 2.6), spot(15.5, 2.7), spot(20, 3.2)],
};
