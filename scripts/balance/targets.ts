import type { PlayerName } from './players';

/** A share of games won, in percent, from the least to the most that is fine. */
export type Range = readonly [least: number, most: number];

/**
 * The share of games that each player should win on each level, by the level's id. Anywhere in the range is as good. The
 * ranges are wide, as few games are partly luck and a level is hard to balance for three players at once.
 */
export const targets: Readonly<Record<string, Readonly<Record<PlayerName, Range>>>> = {
  valley: { beginner: [45, 75], casual: [70, 100], experienced: [95, 100] },
  horseshoe: { beginner: [25, 60], casual: [55, 85], experienced: [95, 100] },
  switchback: { beginner: [10, 40], casual: [40, 70], experienced: [95, 100] },
  stampede: { beginner: [10, 35], casual: [38, 68], experienced: [95, 100] },
  waterhole: { beginner: [5, 30], casual: [36, 64], experienced: [95, 100] },
  narrows: { beginner: [5, 30], casual: [34, 60], experienced: [95, 100] },
  loop: { beginner: [0, 25], casual: [32, 56], experienced: [95, 100] },
  serpent: { beginner: [0, 25], casual: [30, 50], experienced: [95, 100] },
  crossing: { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  spiral: { beginner: [0, 15], casual: [20, 40], experienced: [95, 100] },
  // A new world starts a little easier than the last one ended.
  'last-of-the-jungle': {
    beginner: [0, 25],
    casual: [30, 55],
    experienced: [95, 100],
  },
  'reed-bank': { beginner: [0, 25], casual: [28, 50], experienced: [95, 100] },
  'first-ford': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'lily-pools': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'twin-fords': { beginner: [0, 20], casual: [22, 42], experienced: [95, 100] },
  'heron-bend': { beginner: [0, 20], casual: [22, 42], experienced: [95, 100] },
  'high-water': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'sailjaws-deep': {
    beginner: [0, 15],
    casual: [15, 35],
    experienced: [95, 100],
  },
  'the-rapids': { beginner: [0, 15], casual: [15, 35], experienced: [95, 100] },
  'driftwood-island': {
    beginner: [0, 20],
    casual: [20, 40],
    experienced: [95, 100],
  },
  'where-the-grass-dries': {
    beginner: [0, 25],
    casual: [28, 50],
    experienced: [95, 100],
  },
  'creek-bed': { beginner: [0, 25], casual: [25, 45], experienced: [95, 100] },
  'red-steps': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'geyser-road': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'the-long-ledge': {
    beginner: [0, 20],
    casual: [20, 40],
    experienced: [95, 100],
  },
  'bone-valley': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'thunder-mesa': {
    beginner: [0, 15],
    casual: [15, 35],
    experienced: [95, 100],
  },
  'echo-canyon': { beginner: [0, 15], casual: [20, 40], experienced: [95, 100] },
  'first-frost': { beginner: [0, 15], casual: [18, 38], experienced: [95, 100] },
  'painted-cliffs': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'snow-line': { beginner: [0, 25], casual: [28, 50], experienced: [95, 100] },
  'white-creek': { beginner: [0, 25], casual: [25, 45], experienced: [95, 100] },
  'warm-springs': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'the-ice-bridge': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'whistling-pines': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'lost-camp': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'avalanche-gap': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'blue-cave': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'grey-snow': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'winterclaws-peak': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'black-snow': { beginner: [0, 25], casual: [28, 50], experienced: [95, 100] },
  'burnt-pines': { beginner: [0, 25], casual: [25, 45], experienced: [95, 100] },
  'first-lava': { beginner: [0, 25], casual: [25, 45], experienced: [95, 100] },
  'basalt-steps': { beginner: [0, 20], casual: [22, 42], experienced: [95, 100] },
  'smoking-field': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'glass-road': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'two-eruptions': { beginner: [0, 20], casual: [20, 40], experienced: [95, 100] },
  'ember-night': { beginner: [0, 15], casual: [18, 38], experienced: [95, 100] },
  'craters-edge': { beginner: [0, 15], casual: [15, 35], experienced: [95, 100] },
  'throne-of-the-tyrant': { beginner: [0, 15], casual: [15, 35], experienced: [95, 100] },
  'the-way-down': { beginner: [0, 25], casual: [28, 50], experienced: [95, 100] },
  'last-embers': { beginner: [0, 25], casual: [25, 45], experienced: [95, 100] },
  'glow-moss': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'mushroom-hall': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'firefly-bridge': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'crystal-steps': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'the-quiet-road': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'roots-of-the-jungle': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'no-moon': { beginner: [0, 20], casual: [25, 45], experienced: [95, 100] },
  'nightwings-roost': { beginner: [0, 15], casual: [15, 35], experienced: [95, 100] },
};

/** What a share of games won, in percent, says about a level. */
export function judge(won: number, [least, most]: Range): 'too hard' | 'on target' | 'too easy' {
  if (won < least) return 'too hard';
  return won > most ? 'too easy' : 'on target';
}

/** The range in words. */
export const describeRange = ([least, most]: Range): string => `${least}–${most}%`;

/** Levels that only skilled players should win. They cannot be won with few towers or without upgrades. */
const skilledLevels: readonly string[] = [];
export const isForSkilled = (level: string): boolean => skilledLevels.includes(level);

/**
 * Levels whose numbers are a first guess, by their ids. The balance test lets them be too easy, but still proves that they
 * can be played and won. The list must be empty again after the complete balancing at the end. Levels of the jungle, the
 * river and the highlands are balanced and never belong here.
 */
export const notBalancedYet: readonly string[] = [
  'snow-line',
  'white-creek',
  'warm-springs',
  'the-ice-bridge',
  'whistling-pines',
  'lost-camp',
  'avalanche-gap',
  'blue-cave',
  'grey-snow',
  'winterclaws-peak',
  'black-snow',
  'burnt-pines',
  'first-lava',
  'basalt-steps',
  'smoking-field',
  'glass-road',
  'two-eruptions',
  'ember-night',
  'craters-edge',
  'throne-of-the-tyrant',
  'the-way-down',
  'last-embers',
  'glow-moss',
  'mushroom-hall',
  'firefly-bridge',
  'crystal-steps',
  'the-quiet-road',
  'roots-of-the-jungle',
  'no-moon',
  'nightwings-roost',
];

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
  stampede: 0.4,
  waterhole: 0.4,
  narrows: 0.4,
  loop: 0.4,
  serpent: 0.4,
  crossing: 0.45,
  spiral: 0.5,
  'last-of-the-jungle': 0.4,
  'reed-bank': 0.4,
  'first-ford': 0.45,
  'lily-pools': 0.45,
  'twin-fords': 0.45,
  'heron-bend': 0.45,
  'high-water': 0.45,
  'driftwood-island': 0.45,
  'the-rapids': 0.45,
  'sailjaws-deep': 0.45,
  'where-the-grass-dries': 0.4,
  'creek-bed': 0.4,
  'red-steps': 0.4,
  'geyser-road': 0.4,
  'the-long-ledge': 0.45,
  'bone-valley': 0.45,
  'thunder-mesa': 0.45,
  'echo-canyon': 0.45,
  'first-frost': 0.45,
  'painted-cliffs': 0.4,
  'snow-line': 0.4,
  'white-creek': 0.4,
  'warm-springs': 0.4,
  'the-ice-bridge': 0.4,
  'whistling-pines': 0.4,
  'lost-camp': 0.4,
  'avalanche-gap': 0.4,
  'blue-cave': 0.4,
  'grey-snow': 0.4,
  'winterclaws-peak': 0.4,
  'black-snow': 0.4,
  'burnt-pines': 0.4,
  'first-lava': 0.4,
  'basalt-steps': 0.45,
  'smoking-field': 0.45,
  'glass-road': 0.45,
  'two-eruptions': 0.45,
  'ember-night': 0.45,
  'craters-edge': 0.45,
  'throne-of-the-tyrant': 0.45,
  'the-way-down': 0.4,
  'last-embers': 0.4,
  'glow-moss': 0.4,
  'mushroom-hall': 0.4,
  'firefly-bridge': 0.4,
  'crystal-steps': 0.4,
  'the-quiet-road': 0.4,
  'roots-of-the-jungle': 0.4,
  'no-moon': 0.4,
  'nightwings-roost': 0.45,
};
