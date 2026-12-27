import { tilesFromRiver } from '../../../sim/river';
import type { MapDef } from '../../../sim/types';
import { noise, patches, smooth } from '../../noise';
import type { DirtRoad } from './dirtRoad';
import { blend, type Rgb } from './painting';

const SAND: Rgb = [226, 205, 150];
const FOAM: Rgb = [232, 247, 240];
const SHALLOW: Rgb = [84, 186, 196];
const DEEP: Rgb = [38, 134, 160];
const PALE: Rgb = [126, 210, 212];
/** How uneven the banks are, in tiles. Little, as they show where towers can stand. */
const UNEVEN = 0.16;
/** Tiles of sand along the water. */
const BEACH = 0.34;
/** How much of the road shows through the water of a ford. */
const FORD = 0.72;

/** Tiles from the water's edge as it is painted. Negative in the water, and Infinity without a river. */
export type Bank = (x: number, y: number) => number;

export function bankOf(map: Pick<MapDef, 'river'>): Bank {
  if (!map.river) return () => Number.POSITIVE_INFINITY;
  return (x, y) => {
    const edge = tilesFromRiver(map, { x, y });
    return edge > 1 ? edge : edge + (patches(x * 1.7, y * 1.7, 51) - 0.5) * UNEVEN;
  };
}

/** The colour of a spot this far from the water, with sand and water over the colour of the ground. */
export function waterColor(ground: Rgb, edge: number, road: DirtRoad, x: number, y: number): Rgb {
  if (edge > BEACH) return ground;
  const beside = road.edge(x, y);
  const beach = beside < 0 ? ground : blend(SAND, ground, smooth(0.06, BEACH, edge));
  if (edge > 0.03) return beach;
  const deep = smooth(-0.12, -0.6, edge) * (0.55 + 0.45 * noise(x * 1.3, y * 1.3, 52));
  const calm = blend(SHALLOW, DEEP, deep);
  const pale = 0.55 * smooth(0.56, 0.64, patches(x * 1.1, y * 1.1, 53));
  const water = blend(calm, PALE, pale);
  const ford = blend(water, ground, FORD * smooth(0.05, -0.15, beside));
  const foamy = blend(ford, FOAM, 0.75 * smooth(-0.11, -0.02, edge));
  return blend(foamy, beach, smooth(-0.02, 0.03, edge));
}
