import { levels } from '../../src/data/levels';
import { laterLevels } from '../../src/data/worlds';
import { atFirstVisit } from '../../src/sim/unlocks';

/**
 * Every level with only the branches that are unlocked when a player first comes to it. Those who come to a later world
 * have won the whole jungle, so nothing is locked there.
 */
export const levelsAtFirst = [...atFirstVisit(levels), ...laterLevels] as const;
