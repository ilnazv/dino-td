import type { Theme } from '../look';
import { createJungle, floorColor } from './jungle';
import { MapDetails } from './mapDetails';
import { createPaintedGround } from './paintedGround';
import { Village } from './village';

/** A jungle, with a stone-age village where the road leaves the map. */
export const jungleTheme: Theme = {
  background: floorColor,
  createGround: (map) => {
    const ground = createPaintedGround(map);
    const details = new MapDetails(map);
    ground.add(details.model);
    return { model: ground, cover: (tiles) => details.cover(tiles) };
  },
  createScenery: createJungle,
  createRoadEnd: (map, effects) => new Village(map, effects),
};
