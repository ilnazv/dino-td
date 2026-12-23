import type { MapDef } from '../sim/types';

export const valley: MapDef = {
  id: 'valley',
  width: 14,
  height: 9,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 6 },
    { x: 9, y: 6 },
    { x: 9, y: 3 },
    { x: 13, y: 3 },
  ],
};

/** A U with stepped corners. Dinos leave on the side they came from. */
export const horseshoe: MapDef = {
  id: 'horseshoe',
  width: 12,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 7, y: 1 },
    { x: 7, y: 3 },
    { x: 10, y: 3 },
    { x: 10, y: 7 },
    { x: 7, y: 7 },
    { x: 7, y: 9 },
    { x: 0, y: 9 },
  ],
};
