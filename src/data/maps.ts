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

/** A long road that runs back and forth across a wide map. */
export const switchback: MapDef = {
  id: 'switchback',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 9 },
    { x: 3, y: 9 },
    { x: 3, y: 1 },
    { x: 7, y: 1 },
    { x: 7, y: 6 },
    { x: 11, y: 6 },
    { x: 11, y: 3 },
    { x: 14, y: 3 },
    { x: 14, y: 9 },
    { x: 17, y: 9 },
  ],
};

/** The path crosses itself twice, so one tower can attack the same dinos again. */
export const crossing: MapDef = {
  id: 'crossing',
  width: 15,
  height: 13,
  path: [
    { x: 0, y: 4 },
    { x: 12, y: 4 },
    { x: 12, y: 10 },
    { x: 8, y: 10 },
    { x: 8, y: 1 },
    { x: 4, y: 1 },
    { x: 4, y: 12 },
  ],
};

/** The path winds inwards, and leaves across its own outer turns. */
export const spiral: MapDef = {
  id: 'spiral',
  width: 13,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 11, y: 1 },
    { x: 11, y: 9 },
    { x: 2, y: 9 },
    { x: 2, y: 4 },
    { x: 8, y: 4 },
    { x: 8, y: 6 },
    { x: 5, y: 6 },
    { x: 5, y: 0 },
  ],
};
