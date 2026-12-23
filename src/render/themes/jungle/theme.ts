import type { Theme } from '../look';
import { createJungle, floorColor } from './jungle';
import { Village } from './village';

/** A jungle, with a stone-age village where the road leaves the map. */
export const jungleTheme: Theme = {
  background: floorColor,
  ground: { grass: [0x7fae5a, 0x76a452], path: 0xcfa871 },
  createScenery: createJungle,
  createRoadEnd: (map, effects) => new Village(map, effects),
};
