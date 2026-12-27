import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { atFirstVisit } from '../../src/sim/unlocks';

/**
 * Every level with only the branches that are unlocked when a player first comes to it. Those who come to the river have
 * won the whole jungle, so nothing is locked there.
 */
export const levelsAtFirst = [...atFirstVisit(levels), ...riverLevels] as const;
