import { OBSTACLE_SIZE } from '../../sizes';
import type { Theme } from '../look';
import { plainTheme } from '../plain';
import { Crew } from './clearing/crew';
import { createJungle, floorColor } from './jungle';
import { MapDetails } from './mapDetails';
import { createJungleObstacle } from './obstacles';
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
  createObstacle: (def, left) =>
    createJungleObstacle(def.id, left, OBSTACLE_SIZE) ?? plainTheme.createObstacle(def, left),
  createScenery: createJungle,
  dinos: {
    compy: 'Sunny',
    raptor: 'Tiger',
    triceratops: 'Classic',
    pachycephalosaurus: 'Brawler',
    parasaurolophus: 'Bugle',
    stegosaurus: 'Ember',
    broodMother: 'Bonebeak',
  },
  createRoadEnd: (map, effects) => new Village(map, effects),
  createCrew: (map, effects) => new Crew(map, effects),
};
