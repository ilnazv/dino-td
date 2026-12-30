import type { MapDef } from '../../../sim/types';
import { noise, patches, smooth } from '../../noise';
import { onScreen } from '../../screen';
import type { Hills } from '../look';
import { type Flora, jungleFlora, meadowFlora } from './flora';
import type { Mix } from './mapDetails';
import { blend, type Rgb } from './painting';
import type { Site } from './sights';

export type Shades = readonly [dark: Rgb, middle: Rgb, pale: Rgb];

/** Patches of bare ground between the grass, such as sand. */
interface Bare {
  /** The colour goes from one to the other. */
  readonly colors: readonly [Rgb, Rgb];
  /** Two levels of a noise around a half, between which it begins. Lower ones give more of it. */
  readonly from: number;
  readonly to: number;
  /** How much of it shows on the map, and out in the wild. */
  readonly near: number;
  readonly wild: number;
}

/** Cracks that run through the ground. */
interface Cracks {
  readonly dark: Rgb;
  /** In some places something glows in them, less of it on the map. */
  readonly glow: Rgb;
  /** How strongly it glows on the map, from 0 to 1. A little, if it is not given. */
  readonly near?: number;
}

/** The colours of a river. */
export interface WaterColors {
  readonly deep: Rgb;
  readonly shallow: Rgb;
  /** Patches that catch the light, and the line along the banks. */
  readonly pale: Rgb;
  readonly foam: Rgb;
  readonly beach: Rgb;
  /** Where it is no longer painted. */
  readonly far: Rgb;
  /** Whether it is ice, which does not flow. */
  readonly frozen?: boolean;
}

/** Everything that makes a kind of land look the way it does. `wild` colours are for the floor around the map. */
export interface Land {
  readonly grass: Shades;
  readonly wild: Shades;
  readonly blades: Shades;
  readonly wildBlades: Shades;
  readonly dirt: readonly [Rgb, Rgb];
  readonly roadEdge: Rgb;
  /** The floor so far out that it is no longer painted. */
  readonly plain: Rgb;
  readonly bare?: Bare;
  readonly cracks?: Cracks;
  /** What lies on the objects of the map instead of green moss. */
  readonly moss?: number;
  readonly water: WaterColors;
  /** The shade below plants. */
  readonly shade: Rgb;
  /** How much brighter it is than under the trees of the jungle, from 0 to 1. */
  readonly sun: number;
  readonly tufts: readonly number[];
  /** What films show in the haze. Green hills, if there are none. */
  readonly hills?: Hills;
  readonly pebbles: readonly number[];
  /** The share of the ferns and fallen leaves of the jungle that lie around the map. */
  readonly litter: { readonly fern: number; readonly leaf: number };
  readonly flora: Flora;
  /** Small things on a map that has no mix of its own in `mapDetails.ts`. */
  readonly details?: Mix;
  /** Puts cliffs and other big things around a map. */
  readonly sights?: (site: Site) => void;
}

const riverWater: WaterColors = {
  deep: [38, 134, 160],
  shallow: [84, 186, 196],
  pale: [126, 210, 212],
  foam: [232, 247, 240],
  beach: [226, 205, 150],
  far: [58, 155, 176],
};
const greenTufts = [0x5f9640, 0x79ad4e, 0x9cbf60];
const greyPebbles = [0x9a958a, 0xb0a998, 0x857f78, 0xb99f7c];

export const jungleLand: Land = {
  grass: [
    [95, 143, 67],
    [127, 174, 90],
    [169, 194, 106],
  ],
  wild: [
    [53, 94, 51],
    [71, 118, 61],
    [95, 138, 69],
  ],
  blades: [
    [70, 115, 48],
    [140, 186, 92],
    [196, 212, 122],
  ],
  wildBlades: [
    [38, 72, 34],
    [84, 130, 64],
    [118, 152, 74],
  ],
  dirt: [
    [220, 185, 131],
    [185, 141, 88],
  ],
  roadEdge: [141, 122, 69],
  plain: [71, 118, 61],
  water: riverWater,
  shade: [18, 42, 20],
  sun: 0,
  tufts: greenTufts,
  pebbles: greyPebbles,
  litter: { fern: 1, leaf: 1 },
  flora: jungleFlora,
};

/** Along the river: sunny, yellower grass and pale sand. */
export const meadowLand: Land = {
  grass: [
    [116, 160, 66],
    [156, 190, 82],
    [200, 208, 102],
  ],
  wild: [
    [84, 130, 58],
    [112, 156, 68],
    [150, 180, 80],
  ],
  blades: [
    [84, 132, 50],
    [164, 202, 92],
    [222, 224, 126],
  ],
  wildBlades: [
    [62, 106, 44],
    [118, 164, 70],
    [172, 196, 88],
  ],
  dirt: [
    [232, 204, 150],
    [203, 165, 108],
  ],
  roadEdge: [176, 156, 90],
  plain: [112, 156, 68],
  bare: {
    colors: [
      [220, 201, 144],
      [220, 201, 144],
    ],
    from: 0.55,
    to: 0.68,
    near: 0.22,
    wild: 0.72,
  },
  water: riverWater,
  shade: [18, 42, 20],
  sun: 1,
  tufts: greenTufts,
  pebbles: greyPebbles,
  // Few trees, few leaves.
  litter: { fern: 1, leaf: 0 },
  flora: meadowFlora,
};

/** What lies around a map: one land, or one that goes over into another. */
export interface Country {
  readonly from: Land;
  readonly to: Land;
  /** How much of a spot belongs to `to`, from 0 to 1. */
  readonly share: (x: number, y: number) => number;
}

export const allOf = (land: Land): Country => ({ from: land, to: land, share: () => 1 });
export const theJungle = allOf(jungleLand);
export const theMeadow = allOf(meadowLand);

/**
 * One land where the road comes from, which ends raggedly after this share of the map, and then another. Without a share it ends
 * before the middle.
 */
export function goingOver(from: Land, to: Land, { path }: MapDef, ends = 0.2): Country {
  const [start, end] = [path[0], path.at(-1)];
  if (!start || !end) return allOf(from);
  const [dx, dy] = [end.x - start.x, end.y - start.y];
  const share = (x: number, y: number) => {
    const along = ((x - start.x) * dx + (y - start.y) * dy) / (dx * dx + dy * dy);
    return smooth(ends, ends + 0.22, along + (patches(x * 0.5, y * 0.5, 73) - 0.5) * 0.3);
  };
  return { from, to, share };
}

export const forestEdge = (map: MapDef): Country => goingOver(jungleLand, meadowLand, map);

/** The same on a map of levels: the land that the road comes from is still in sight on the left. */
export const comingFrom = (from: Land, to: Land): Country => ({
  from,
  to,
  share: (x, z) =>
    smooth(-11.5, -7.5, onScreen(x, z).x + (patches(x * 0.5, z * 0.5, 34) - 0.5) * 4),
});

/** The land of a single thing somewhere. Where two meet, `chance` from 0 to 1 decides, so that things of both mingle. */
export function landAt({ from, to, share }: Country, x: number, y: number, chance = 0.5): Land {
  return from === to || chance < share(x, y) ? to : from;
}

/** A colour of the country where `share` of it is the second land. */
export function landColor({ from, to }: Country, share: number, colorOf: (land: Land) => Rgb): Rgb {
  if (share <= 0) return colorOf(from);
  if (share >= 1 || from === to) return colorOf(to);
  return blend(colorOf(from), colorOf(to), share);
}

/** Adds the patches of bare ground, more of them out in the wild. */
export function withBare(
  grass: Rgb,
  { from, to }: Country,
  share: number,
  wild: number,
  x: number,
  y: number,
): Rgb {
  const first = share < 1 ? addBare(grass, from.bare, 1 - share, wild, x, y) : grass;
  return share > 0 ? addBare(first, to.bare, share, wild, x, y) : first;
}

function addBare(
  grass: Rgb,
  bare: Bare | undefined,
  share: number,
  wild: number,
  x: number,
  y: number,
) {
  if (!bare) return grass;
  const { colors, from, to, near } = bare;
  const much = smooth(from, to, patches(x * 0.55, y * 0.55, 77));
  if (much === 0) return grass;
  const [one, other] = colors;
  const color = one === other ? one : blend(one, other, patches(x * 1.7, y * 1.7, 78));
  return blend(grass, color, much * share * (near + (bare.wild - near) * wild));
}

/** Adds the cracks of the ground, which are thinner where they glow. */
export function withCracks(
  ground: Rgb,
  { from, to }: Country,
  share: number,
  wild: number,
  x: number,
  y: number,
): Rgb {
  const { cracks } = share < 0.5 ? from : to;
  if (!cracks) return ground;
  const { near = 0.15 } = cracks;
  const [bentX, bentY] = [8, 9].map((seed) => 0.8 * noise(x * 1.7, y * 1.7, seed));
  const away = Math.abs(noise((x + (bentX ?? 0)) * 0.75, (y + (bentY ?? 0)) * 0.75, 51) - 0.5);
  if (away > 0.05) return ground;
  const cracked = blend(ground, cracks.dark, 0.8 * smooth(0.05, 0.02, away));
  const hot = smooth(0.5, 0.62, patches(x * 0.4, y * 0.4, 14)) * (near + (1 - near) * wild);
  return blend(cracked, cracks.glow, hot * smooth(0.024, 0.006, away));
}
