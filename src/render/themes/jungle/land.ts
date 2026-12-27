import type { MapDef } from '../../../sim/types';
import { patches, smooth } from '../../noise';
import { blend, type Rgb } from './painting';

type Shades = readonly [dark: Rgb, middle: Rgb, pale: Rgb];

/** The colours of a kind of land. `wild` ones are for the floor around the map. */
export interface Land {
  readonly grass: Shades;
  readonly wild: Shades;
  readonly blades: Shades;
  readonly wildBlades: Shades;
  readonly dirt: readonly [Rgb, Rgb];
  readonly roadEdge: Rgb;
  /** The floor so far out that it is no longer painted. */
  readonly plain: Rgb;
}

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
};
const SAND: Rgb = [220, 201, 144];

/** How much of a spot belongs to the meadow, from 0 in the jungle to 1. */
export type Meadow = (x: number, y: number) => number;

export const noMeadow: Meadow = () => 0;
export const allMeadow: Meadow = () => 1;

/** Forest where the road comes from, which ends raggedly before the middle of the map. */
export function forestEdge({ path }: MapDef): Meadow {
  const [start, end] = [path[0], path.at(-1)];
  if (!start || !end) return noMeadow;
  const [dx, dy] = [end.x - start.x, end.y - start.y];
  return (x, y) => {
    const along = ((x - start.x) * dx + (y - start.y) * dy) / (dx * dx + dy * dy);
    return smooth(0.2, 0.42, along + (patches(x * 0.5, y * 0.5, 73) - 0.5) * 0.3);
  };
}

/** A colour of the land somewhere, where `meadow` of it is meadow. */
export function landColor(meadow: number, colorOf: (land: Land) => Rgb): Rgb {
  if (meadow <= 0) return colorOf(jungleLand);
  if (meadow >= 1) return colorOf(meadowLand);
  return blend(colorOf(jungleLand), colorOf(meadowLand), meadow);
}

/** Patches of sand between the grass of the meadow, more of them out in the wild. */
export function withSand(grass: Rgb, meadow: number, wild: number, x: number, y: number): Rgb {
  if (meadow <= 0) return grass;
  const bare = smooth(0.55, 0.68, patches(x * 0.55, y * 0.55, 77));
  return blend(grass, SAND, bare * meadow * (0.22 + 0.5 * wild));
}
