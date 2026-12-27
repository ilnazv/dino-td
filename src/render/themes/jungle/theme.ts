import type { MapDef } from '../../../sim/types';
import { Ripples } from '../../ripples';
import { OBSTACLE_SIZE } from '../../sizes';
import type { DinoChoice, Theme } from '../look';
import { plainTheme } from '../plain';
import { Crew } from './clearing/crew';
import { dirtRoad } from './dirtRoad';
import { Flood } from './flood';
import { createJungle, floorColor } from './jungle';
import {
  allMeadow,
  forestEdge,
  jungleLand,
  type Land,
  type Meadow,
  meadowLand,
  noMeadow,
} from './land';
import { MapDetails } from './mapDetails';
import { createJungleObstacle } from './obstacles';
import { createPaintedGround } from './paintedGround';
import { createRedRocks } from './redRocks';
import { createRiverStones, stonyArea } from './riverStones';
import { Village } from './village';
import { bankOf } from './water';

const jungleDinos: DinoChoice = {
  compy: 'Sunny',
  raptor: 'Tiger',
  triceratops: 'Classic',
  pachycephalosaurus: 'Brawler',
  parasaurolophus: 'Bugle',
  stegosaurus: 'Ember',
  broodMother: 'Bonebeak',
};
/** The hardest four of the jungle went on to the river, which has changed them. */
const riverDinos: DinoChoice = {
  ...jungleDinos,
  triceratops: 'Mossback',
  pachycephalosaurus: 'Bullseye',
  parasaurolophus: 'Sailback',
  stegosaurus: 'Lilyplate',
  baryonyx: 'Tidefin',
  halszkaraptor: 'Paddlefoot',
  dilophosaurus: 'Mudcrest',
  oldSailjaw: 'Sailjaw',
};

/** The last level of the river, from which the red cliffs of the next world can be seen. */
const CLIFFS = 'sailjaws-deep';
/** Where the water is wild, and how much faster it flows there. */
const WILD = 'the-rapids';
const RAPID = 3;

/** Jungle, meadow or both, with a stone-age village where the road leaves the map. */
const landTheme = (land: Land, meadowOf: (map: MapDef) => Meadow, dinos: DinoChoice): Theme => ({
  background: floorColor(land),
  createGround: (map) => {
    const ground = createPaintedGround(map, meadowOf(map));
    const wild = map.id === WILD;
    const details = new MapDetails(map);
    ground.add(details.model);
    if (map.river)
      ground.add(
        createRiverStones(stonyArea(map), bankOf(map), dirtRoad(map), meadowOf(map), wild),
      );
    if (map.id === CLIFFS) ground.add(createRedRocks(map));
    const ripples = map.river && new Ripples(map.river, wild ? RAPID : 1);
    if (ripples) ground.add(ripples.model);
    const flood = map.river?.floods ? new Flood(map, map.river.floods) : null;
    if (flood) ground.add(flood.model);
    return {
      model: ground,
      cover: (tiles) => details.cover(tiles),
      update: (seconds, height) => {
        ripples?.update(seconds);
        flood?.rise(height);
      },
    };
  },
  createObstacle: (def, left) =>
    createJungleObstacle(def.id, left, OBSTACLE_SIZE) ?? plainTheme.createObstacle(def, left),
  createScenery: (map, whole) => createJungle(map, meadowOf(map), whole),
  dinos,
  createRoadEnd: (map, effects) => new Village(map, effects),
  createCrew: (map, effects) => new Crew(map, effects),
});

export const jungleTheme = landTheme(jungleLand, () => noMeadow, jungleDinos);
/** The open land along the Great River. */
export const riverTheme = landTheme(meadowLand, () => allMeadow, riverDinos);
/** Where the jungle ends: forest at the start of the road, and meadow at its end. */
export const forestEdgeTheme = landTheme(meadowLand, forestEdge, riverDinos);
