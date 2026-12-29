import { Color } from 'three';
import type { MapDef } from '../../../sim/types';
import { Ripples } from '../../ripples';
import { OBSTACLE_SIZE } from '../../sizes';
import type { DinoChoice, Theme } from '../look';
import { Warmth } from '../pass/warmth';
import { plainTheme } from '../plain';
import { Crew } from './clearing/crew';
import { dirtRoad } from './dirtRoad';
import { Flood } from './flood';
import { createJungle, floorColor } from './jungle';
import type { Country, Land } from './land';
import { MapDetails } from './mapDetails';
import { createJungleObstacle } from './obstacles';
import { createPaintedGround } from './paintedGround';
import { createRedRocks } from './redRocks';
import { createRiverStones, stonyArea } from './riverStones';
import { Village } from './village';
import { bankOf } from './water';

/** The last level of the river, from which the red cliffs of the next world can be seen. */
const CLIFFS = 'sailjaws-deep';
/** Where the water is wild, and how much faster it flows there. */
const WILD = 'the-rapids';
const RAPID = 3;
const greenHills = { colors: [0x4d7a4c, 0x3f6b48], top: 0 };

/**
 * The theme of a world: its land, or two that meet, with a stone-age village where the road leaves the map. `land` is
 * the one far out.
 */
export const landTheme = (
  land: Land,
  countryOf: (map: MapDef) => Country,
  dinos: DinoChoice,
): Theme => ({
  background: floorColor(land),
  nearGround: { hills: land.hills ?? greenHills, tufts: land.tufts },
  createGround: (map) => {
    const country = countryOf(map);
    const ground = createPaintedGround(map, country);
    const wild = map.id === WILD;
    const details = new MapDetails(map, country);
    ground.add(details.model);
    if (map.river)
      ground.add(createRiverStones(stonyArea(map), bankOf(map), dirtRoad(map), country, wild));
    if (map.id === CLIFFS) ground.add(createRedRocks(map));
    const far = new Color(`rgb(${land.water.far.join()})`);
    const speed = land.water.frozen ? 0 : wild ? RAPID : 1;
    const ripples = map.river && new Ripples(map.river, speed, far);
    if (ripples) ground.add(ripples.model);
    const flood = map.river?.floods ? new Flood(map, map.river.floods) : null;
    if (flood) ground.add(flood.model);
    const warmth = map.cold && new Warmth(map);
    if (warmth) ground.add(warmth.model);
    const pits = map.obstacles?.filter(({ def }) => def.lights) ?? [];
    const hearths = [...(map.cold?.warmth ?? []), ...pits].map(({ tile }) => tile);
    return {
      model: ground,
      cover: (tiles) => details.cover([...tiles, ...hearths]),
      warm: (places) => warmth?.warm(places),
      update: (seconds, height) => {
        warmth?.update(seconds);
        ripples?.update(seconds);
        flood?.rise(height);
      },
    };
  },
  createObstacle: (def, left) =>
    createJungleObstacle(def.id, left, OBSTACLE_SIZE, land.moss) ??
    plainTheme.createObstacle(def, left),
  createScenery: (map, whole) => createJungle(map, countryOf(map), whole),
  dinos,
  createRoadEnd: (map, effects) => new Village(map, effects),
  createCrew: (map, effects) => new Crew(map, effects),
});
