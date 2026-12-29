import { groundAt } from '../../screen';
import { cliff } from '../highlands/sights';
import type { Sight } from '../jungle/sights';
import { coldCliffs } from '../pass/sights';
import { blackCliffs, fireMountain, lavaPool } from './sights';

/** What stands on the map of levels: spots on the screen, radius and height of its cliffs. The first ones have snow on them. */
const COLD = [
  [-13.4, 5.4, 1.3, 1.6],
  [-13.2, 0.2, 1.2, 1.2],
] as const;
const BLACK = [
  [-11.8, -6.4, 1.3, 1.5],
  [-4.6, 6.4, 1.1, 1.2],
  [8.4, 6.2, 1.3, 1.6],
  [13.4, 4.2, 1.3, 1.9],
  [-4.4, -8, 1.2, 0.9],
  [8.6, -8, 1.3, 1],
] as const;
const onMap = (across: number, up: number, make: (x: number, z: number) => Sight): Sight => {
  const { x, z } = groundAt({ x: across, y: up });
  return make(x, z);
};
export const ashMapSights: readonly Sight[] = [
  ...COLD.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 110 + i, coldCliffs)),
  ),
  ...BLACK.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 120 + i, blackCliffs)),
  ),
  // The road ends below the mountain.
  onMap(10.4, -3.4, (x, z) => fireMountain(x, z, 1.7, 2.2)),
  onMap(-1.6, -2.3, (x, z) => lavaPool(x, z, 0.55, 9)),
];
