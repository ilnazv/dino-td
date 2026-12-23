import type { Theme } from '../look';
import { createJungle, floorColor } from './jungle';
import { createPaintedGround } from './paintedGround';
import { Village } from './village';

/** A jungle, with a stone-age village where the road leaves the map. */
export const jungleTheme: Theme = {
  background: floorColor,
  createGround: createPaintedGround,
  createScenery: createJungle,
  createRoadEnd: (map, effects) => new Village(map, effects),
};
