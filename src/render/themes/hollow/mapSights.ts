import { groundAt } from '../../screen';
import { blackCliffs } from '../ashlands/sights';
import { cliff, giantBones } from '../highlands/sights';
import type { Sight } from '../jungle/sights';
import { darkCliffs, greatCrystal } from './sights';

/** What stands on the map of levels: spots on the screen, radius and height of its cliffs. The first ones are of the rim. */
const BLACK = [
  [-13.4, 5.6, 1.3, 1.9],
  [-13.2, 0.4, 1.2, 1.4],
] as const;
const DARK = [
  [-11.6, -5.6, 1.2, 1.4],
  [-3.6, 7.4, 1.2, 1.4],
  [7.8, 7.2, 1.3, 1.7],
  [13.2, 4.4, 1.3, 2],
  [12.8, -5, 1.2, 1.4],
] as const;
/** Spots on the screen and height of the great crystals, most of them around the last place. */
const CRYSTALS = [
  [4.6, 0.9, 1.3],
  [1.7, 1.6, 1],
  [4.4, -1.9, 1.1],
] as const;

const onMap = (across: number, up: number, make: (x: number, z: number) => Sight): Sight => {
  const { x, z } = groundAt({ x: across, y: up });
  return make(x, z);
};
export const hollowMapSights: readonly Sight[] = [
  ...BLACK.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 130 + i, blackCliffs)),
  ),
  ...DARK.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 140 + i, darkCliffs)),
  ),
  ...CRYSTALS.map(([across, up, height], i) =>
    onMap(across, up, (x, z) => greatCrystal(x, z, height, 150 + i)),
  ),
  onMap(-10.8, -1.2, (x, z) => giantBones(x, z, 0.5)),
];
