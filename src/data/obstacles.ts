import type { ObstacleDef } from '../sim/types';

export const boulder: ObstacleDef = { id: 'boulder', name: 'Boulder', width: 1, depth: 1 };
export const stump: ObstacleDef = { id: 'stump', name: 'Tree stump', width: 1, depth: 1 };
export const mound: ObstacleDef = { id: 'mound', name: 'Termite mound', width: 1, depth: 1 };
export const bush: ObstacleDef = { id: 'bush', name: 'Berry bush', width: 1, depth: 1 };
export const nest: ObstacleDef = { id: 'nest', name: 'Old nest', width: 1, depth: 1 };
export const plant: ObstacleDef = { id: 'plant', name: 'Giant leaf plant', width: 1, depth: 1 };
export const snapper: ObstacleDef = { id: 'snapper', name: 'Snapping plant', width: 1, depth: 1 };
/** What is left of a slab from the back of Thunderfoot. */
export const rubble: ObstacleDef = { id: 'rubble', name: 'Fallen cliff', width: 1, depth: 1 };
export const log: ObstacleDef = { id: 'log', name: 'Fallen log', width: 2, depth: 1 };
export const skeleton: ObstacleDef = { id: 'skeleton', name: 'Dino skeleton', width: 2, depth: 1 };
export const pond: ObstacleDef = { id: 'pond', name: 'Pond', width: 2, depth: 2 };
export const rocks: ObstacleDef = { id: 'rocks', name: 'Mossy rocks', width: 2, depth: 2 };
export const stones: ObstacleDef = { id: 'stones', name: 'Standing stones', width: 2, depth: 2 };

export const obstacles: readonly ObstacleDef[] = [
  boulder,
  stump,
  mound,
  bush,
  nest,
  plant,
  snapper,
  rubble,
  log,
  skeleton,
  pond,
  rocks,
  stones,
];
