import { tilesFromRiver } from '../../../sim/river';
import type { MapDef } from '../../../sim/types';
import { noise, patches, smooth } from '../../noise';
import type { DirtRoad } from './dirtRoad';
import { landColor, theJungle } from './land';
import { blend, type Rgb } from './painting';

const MUD: Rgb = [128, 112, 74];
const WRACK: Rgb = [92, 74, 46];
/** How uneven the banks are, in tiles. Little, as they show where towers can stand. */
const UNEVEN = 0.16;
/** Tiles of sand along the water. */
const BEACH = 0.34;
/** How much of the road shows through the water of a ford, and through ice. */
const FORD = 0.72;
const ICY_FORD = 0.24;

/** Tiles from the water's edge as it is painted. Negative in the water, and Infinity without a river. */
export type Bank = (x: number, y: number) => number;

export function bankOf(map: Pick<MapDef, 'river'>): Bank {
  if (!map.river) return () => Number.POSITIVE_INFINITY;
  const { floods = 0 } = map.river;
  return (x, y) => {
    const edge = tilesFromRiver(map, { x, y });
    return edge > 1 + floods ? edge : edge + (patches(x * 1.7, y * 1.7, 51) - 0.5) * UNEVEN;
  };
}

/** The colour of ground that the river floods now and then: darker, with what the highest water left behind along its edge. */
export function soaked(ground: Rgb, edge: number, floods: number, x: number, y: number): Rgb {
  if (edge < 0 || edge > floods + 0.1) return ground;
  const wet = 0.3 + 0.35 * patches(x * 1.5, y * 1.5, 55);
  const mud = blend(ground, MUD, wet * smooth(floods, floods - 0.25, edge));
  const washedUp = smooth(0.12, 0.03, Math.abs(edge - floods + 0.05)) * noise(x * 6, y * 6, 56);
  return blend(mud, WRACK, 0.75 * washedUp);
}

/** The colour of a spot this far from the water, with sand and water over the colour of the ground. */
export function waterColor(
  ground: Rgb,
  edge: number,
  road: DirtRoad,
  x: number,
  y: number,
  country = theJungle,
): Rgb {
  if (edge > BEACH) return ground;
  const share = country.share(x, y);
  const sand = landColor(country, share, ({ water }) => water.beach);
  const beside = road.edge(x, y);
  const beach = beside < 0 ? ground : blend(sand, ground, smooth(0.06, BEACH, edge));
  if (edge > 0.03) return beach;
  const deepest = landColor(country, share, ({ water }) => water.deep);
  const shallow = landColor(country, share, ({ water }) => water.shallow);
  const lit = landColor(country, share, ({ water }) => water.pale);
  const foam = landColor(country, share, ({ water }) => water.foam);
  const deep = smooth(-0.12, -0.6, edge) * (0.55 + 0.45 * noise(x * 1.3, y * 1.3, 52));
  const calm = blend(shallow, deepest, deep);
  const pale = 0.55 * smooth(0.56, 0.64, patches(x * 1.1, y * 1.1, 53));
  const water = blend(calm, lit, pale);
  const clear = country.to.water.frozen ? ICY_FORD : FORD;
  const ford = blend(water, ground, clear * smooth(0.05, -0.15, beside));
  const foamy = blend(ford, foam, 0.75 * smooth(-0.11, -0.02, edge));
  return blend(foamy, beach, smooth(-0.02, 0.03, edge));
}
