import { groundAt } from '../../screen';
import { cliff, hotSpring } from '../highlands/sights';
import type { Sight } from '../jungle/sights';
import { coldCliffs } from './sights';

/** What stands on the map of levels: spots on the screen, radius and height of its cliffs. The first ones have no snow yet. */
const RED = [
  [-13.6, -1.6, 1.3, 1.5],
  [-13.4, -8, 1.2, 1.1],
] as const;
const COLD = [
  [-12.4, 4.6, 1.3, 1.9],
  [-5.4, 6.2, 1.1, 1.2],
  [9.7, 5.6, 1.5, 2.3],
  [13, 0.4, 1.3, 1.7],
  [-2.6, -8, 1.2, 0.9],
  [7.4, -8.2, 1.3, 1],
] as const;
const onMap = (across: number, up: number, make: (x: number, z: number) => Sight): Sight => {
  const { x, z } = groundAt({ x: across, y: up });
  return make(x, z);
};
export const passMapSights: readonly Sight[] = [
  ...RED.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 80 + i)),
  ),
  ...COLD.map(([across, up, radius, height], i) =>
    onMap(across, up, (x, z) => cliff(x, z, radius, height, 90 + i, coldCliffs)),
  ),
  onMap(7.6, 1.5, (x, z) => hotSpring(x, z, 0.6, 7)),
];
