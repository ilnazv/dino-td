import { levels } from '../../src/data/levels';
import { atFirstVisit } from '../../src/sim/unlocks';

/** Every level with only the branches that are unlocked when a player first comes to it. */
export const levelsAtFirst = atFirstVisit(levels);
