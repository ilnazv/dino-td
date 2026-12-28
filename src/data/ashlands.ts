import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { boulder, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/** Levels of the Ashlands, the fifth world. The beta opens one right away with `/beta/?level=cinder-field`. */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the Ashlands while they are built. It is on no map of levels. */
const cinderField: MapDef = {
  id: 'cinder-field',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 6 },
    { x: 4, y: 6 },
    { x: 4, y: 2 },
    { x: 9, y: 2 },
    { x: 9, y: 7 },
    { x: 15, y: 7 },
  ],
  obstacles: [
    at(boulder, 1, 3),
    at(skeleton, 12, 4),
    at(stones, 7, 8),
    at(boulder, 11, 1),
    at(stones, 2, 8),
  ],
};
export const cinderFieldLevel: LevelDef = {
  ...reedBankLevel,
  id: 'cinder-field',
  name: 'Cinder Field',
  map: cinderField,
  theme: 'ashlands',
};
