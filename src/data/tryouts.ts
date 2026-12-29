import type { LevelDef } from '../sim/types';
import { burntPinesLevel, cinderFieldLevel } from './ashlands';
import { redEarthLevel } from './highlands';
import { craterRimLevel, darkTrial, mossBedLevel } from './hollow';
import { firstSnowLevel } from './pass';
import { trialLevels } from './trials';

/** Levels that are on no map, made to try out a rule or to look at a world. The beta lists them all. */
export const tryouts: readonly LevelDef[] = [
  ...trialLevels,
  darkTrial,
  redEarthLevel,
  firstSnowLevel,
  cinderFieldLevel,
  burntPinesLevel,
  craterRimLevel,
  mossBedLevel,
];
