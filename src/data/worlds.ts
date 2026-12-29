import type { LevelDef, RegionDef } from '../sim/types';
import { theAshlands } from './ashlands';
import { redHighlands } from './highlands';
import { theHollow } from './hollow';
import { frozenPass } from './pass';
import { jungle } from './regions';
import { greatRiver } from './river';

/** In the order in which the road leads through them. Which of them players can get to is decided in `src/gates.ts`. */
export const worlds: readonly RegionDef[] = [
  jungle,
  greatRiver,
  redHighlands,
  frozenPass,
  theAshlands,
  theHollow,
];
/** The levels of all worlds after the first. Who comes there has won the whole jungle, so they lock no upgrades. */
export const laterLevels: readonly LevelDef[] = worlds
  .slice(1)
  .flatMap(({ places }) => places.map(({ level }) => level));
