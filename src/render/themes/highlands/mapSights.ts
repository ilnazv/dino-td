import { groundAt } from '../../screen';
import type { Sight } from '../jungle/sights';
import { cliff, giantBones, hotSpring } from './sights';

/** What stands on the map of levels: spots on the screen, radius and height of its cliffs, and the rest. */
const MAP_CLIFFS = [
  [-0.9, 6.2, 1.1, 1.5],
  [4, 6.3, 1.4, 1.2],
  [11.6, 5.6, 1.5, 2],
  [6.2, 1.9, 0.6, 0.6],
  [12.6, -2.2, 1.2, 1.5],
  [5.8, -6.8, 1.2, 1],
  [-10, -7.6, 1.3, 1.1],
  [-13.5, -4.6, 1.3, 1.6],
] as const;
export const mapSights: readonly Sight[] = [
  ...MAP_CLIFFS.map(([across, up, radius, height], i) => {
    const { x, z } = groundAt({ x: across, y: up });
    return cliff(x, z, radius, height, 60 + i);
  }),
  onMap(-6.4, -6, (x, z) => giantBones(x, z, 0.5)),
  onMap(6, -1.6, (x, z) => hotSpring(x, z, 0.6, 4)),
];
function onMap(across: number, up: number, make: (x: number, z: number) => Sight): Sight {
  const { x, z } = groundAt({ x: across, y: up });
  return make(x, z);
}
