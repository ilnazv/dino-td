import type { MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import {
  boulder,
  bush,
  log,
  mound,
  nest,
  plant,
  pond,
  rocks,
  skeleton,
  snapper,
  stones,
  stump,
} from './obstacles';

/** Puts an object on the map. `x` and `y` are its lowest. */
const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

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
  obstacles: [
    at(pond, 6, 3),
    at(rocks, 11, 0),
    at(log, 1, 4),
    at(skeleton, 11, 7),
    at(boulder, 5, 0),
    at(boulder, 3, 4),
    at(stump, 11, 5),
    at(mound, 2, 0),
    at(nest, 7, 7),
    at(bush, 3, 7),
    at(plant, 10, 4),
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
  obstacles: [
    at(pond, 3, 4),
    at(stones, 9, 0),
    at(log, 8, 5),
    at(skeleton, 9, 9),
    at(boulder, 6, 3),
    at(stump, 6, 6),
    at(bush, 5, 7),
    at(plant, 1, 3),
    at(nest, 1, 7),
    at(mound, 11, 4),
    at(snapper, 8, 8),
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
  obstacles: [
    at(pond, 4, 5),
    at(pond, 8, 8),
    at(rocks, 9, 2),
    at(stones, 15, 1),
    at(log, 0, 3),
    at(log, 12, 7),
    at(skeleton, 16, 6),
    at(boulder, 5, 3),
    at(mound, 1, 6),
    at(stump, 9, 5),
    at(bush, 12, 4),
    at(plant, 13, 5),
    at(nest, 6, 8),
    at(snapper, 12, 1),
  ],
};

/** A dry plain with a road so straight that a harpoon can fly along it. */
export const stampede: MapDef = {
  id: 'stampede',
  width: 18,
  height: 7,
  path: [
    { x: 0, y: 2 },
    { x: 8, y: 2 },
    { x: 8, y: 4 },
    { x: 17, y: 4 },
  ],
  obstacles: [
    at(rocks, 11, 0),
    at(stones, 5, 5),
    at(skeleton, 2, 4),
    at(log, 11, 6),
    at(boulder, 5, 3),
    at(boulder, 15, 5),
    at(mound, 1, 0),
    at(mound, 14, 2),
    at(stump, 10, 3),
    at(bush, 8, 0),
    at(nest, 16, 2),
  ],
};

/** Animals come to drink inside the bend, and their ponds lie where towers would reach the most road. */
export const waterhole: MapDef = {
  id: 'waterhole',
  width: 14,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 2 },
    { x: 13, y: 2 },
  ],
  obstacles: [
    at(pond, 5, 5),
    at(pond, 7, 3),
    at(pond, 2, 3),
    at(pond, 10, 3),
    at(boulder, 3, 6),
    at(stump, 10, 6),
    at(plant, 6, 1),
    at(plant, 6, 8),
    at(snapper, 5, 3),
    at(bush, 1, 0),
    at(nest, 12, 0),
  ],
};

/** The smallest map. The road fills it, so there is little room, and few towers have to do a lot. */
export const narrows: MapDef = {
  id: 'narrows',
  width: 9,
  height: 9,
  path: [
    { x: 0, y: 1 },
    { x: 6, y: 1 },
    { x: 6, y: 4 },
    { x: 2, y: 4 },
    { x: 2, y: 7 },
    { x: 8, y: 7 },
  ],
  obstacles: [
    at(rocks, 5, 5),
    at(log, 3, 2),
    at(boulder, 5, 3),
    at(boulder, 7, 2),
    at(mound, 1, 3),
    at(stump, 3, 6),
    at(snapper, 1, 6),
  ],
};

/** The road crosses itself once, around a loop so small that a tower in it reaches all sides. */
export const loop: MapDef = {
  id: 'loop',
  width: 13,
  height: 11,
  path: [
    { x: 0, y: 3 },
    { x: 2, y: 3 },
    { x: 2, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 4 },
    { x: 6, y: 4 },
    { x: 6, y: 10 },
  ],
  obstacles: [
    at(pond, 3, 4),
    at(stones, 10, 8),
    at(rocks, 3, 0),
    at(log, 8, 2),
    at(skeleton, 11, 5),
    at(boulder, 5, 6),
    at(plant, 0, 5),
    at(mound, 11, 2),
    at(nest, 4, 9),
    at(bush, 1, 9),
    at(stump, 7, 8),
    at(snapper, 6, 2),
  ],
};

/** A wide map, over which the road winds up and down like a snake. */
export const serpent: MapDef = {
  id: 'serpent',
  width: 18,
  height: 8,
  path: [
    { x: 0, y: 5 },
    { x: 3, y: 5 },
    { x: 3, y: 2 },
    { x: 8, y: 2 },
    { x: 8, y: 5 },
    { x: 13, y: 5 },
    { x: 13, y: 2 },
    { x: 17, y: 2 },
  ],
  obstacles: [
    at(pond, 5, 4),
    at(rocks, 10, 2),
    at(stones, 0, 2),
    at(log, 6, 0),
    at(skeleton, 15, 4),
    at(boulder, 4, 3),
    at(plant, 7, 6),
    at(mound, 11, 6),
    at(bush, 14, 0),
    at(nest, 1, 7),
    at(stump, 12, 1),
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
  obstacles: [
    at(pond, 10, 6),
    at(stones, 1, 8),
    at(rocks, 11, 0),
    at(log, 5, 9),
    at(log, 10, 12),
    at(skeleton, 1, 1),
    at(snapper, 6, 2),
    at(snapper, 13, 8),
    at(plant, 7, 6),
    at(boulder, 5, 5),
    at(stump, 9, 9),
    at(mound, 13, 3),
    at(nest, 6, 12),
    at(bush, 10, 3),
    at(bush, 2, 6),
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
  obstacles: [
    at(rocks, 9, 7),
    at(stones, 0, 5),
    at(skeleton, 6, 8),
    at(log, 7, 2),
    at(snapper, 7, 5),
    at(plant, 3, 6),
    at(mound, 9, 3),
    at(stump, 3, 2),
    at(nest, 12, 4),
  ],
};
