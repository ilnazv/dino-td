import type { PlayerName } from './players';

/**
 * The share of games, in percent, that each player should win on each level, by the level's id. The last two levels
 * are for skilled players.
 */
export const targets: Readonly<Record<string, Readonly<Record<PlayerName, number>>>> = {
  valley: { beginner: 60, casual: 85, experienced: 100, expert: 100 },
  horseshoe: { beginner: 40, casual: 70, experienced: 95, expert: 100 },
  switchback: { beginner: 25, casual: 55, experienced: 90, expert: 100 },
  crossing: { beginner: 0, casual: 5, experienced: 80, expert: 95 },
  spiral: { beginner: 0, casual: 5, experienced: 70, expert: 90 },
};

/** How many percentage points from its target a result may be, as so few games are partly luck. */
export const LEEWAY = 15;

/** What a share of games won, in percent, says about a level. */
export function judge(won: number, target: number): 'too hard' | 'on target' | 'too easy' {
  if (won < target - LEEWAY) return 'too hard';
  return won > target + LEEWAY ? 'too easy' : 'on target';
}

/**
 * How many dinos may be on the map at once, as `mostAtOnce` counts them. More are hard to tell apart. A level may have
 * its own limit in `crowdLimits` if its map or its idea needs more, but never just to make it harder.
 */
export const CROWD_LIMIT = 60;
const crowdLimits: Readonly<Record<string, number>> = {};
export const crowdLimitOf = (level: string): number => crowdLimits[level] ?? CROWD_LIMIT;

/**
 * For each level, a share of the money earned that is too little to always win with, whatever the plan.
 * It rises, so later levels are harder, and keeps players from having far more money than they need.
 */
export const tooLittle: Readonly<Record<string, number>> = {
  valley: 0.3,
  horseshoe: 0.3,
  switchback: 0.4,
  crossing: 0.7,
  spiral: 0.75,
};
