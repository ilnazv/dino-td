import type { LevelDef } from '../../src/sim/types';
import { type Choice, strengthOn, withOnly } from './branches';
import { type Change, withChanges } from './changes';
import { mostAtOnce } from './crowd';
import { levelsAtFirst } from './levels';
import { fewTowersPlans, mixedPlans, singleKindPlans, upgradePlans } from './plans';
import { type Plan, play, type Start } from './play';
import { type PlayerName, playAs } from './players';
import { crowdLimitOf, isForSkilled, tooLittle } from './targets';

/** Changes to one group of dinos in a wave. */
export interface GroupTweak {
  /** How many times as many dinos come. */
  readonly size: number;
  /** How many seconds later it comes. */
  readonly later: number;
  /** How many times as far apart its dinos walk. */
  readonly apart: number;
}

/** Changes to the money and the waves of a level. */
export interface Tweak {
  /** Added to the money at the start. */
  readonly money: number;
  /** Added to the money paid for every wave. */
  readonly pay: number;
  /** Added to the money paid for each wave, on top of that. */
  readonly pays: readonly number[];
  /** How many times as many dinos come in each wave. */
  readonly sizes: readonly number[];
  /** The changes to each group of each wave, on top of that. */
  readonly groups: readonly (readonly GroupTweak[])[];
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

export function withTweak(level: LevelDef, { money, pay, pays, sizes, groups }: Tweak): LevelDef {
  return {
    ...level,
    startingMoney: level.startingMoney + money,
    waveRewards: level.waveRewards.map((reward, i) => Math.max(0, reward + pay + (pays[i] ?? 0))),
    waves: level.waves.map((wave, i) =>
      wave.map((group, k) => {
        // A boss comes alone and in its own time.
        if (group.enemy.boss) return group;
        const { size, later, apart } = groups[i]?.[k] ?? sameGroup;
        return {
          ...group,
          count: Math.max(1, Math.round(group.count * (sizes[i] ?? 1) * size)),
          start: later === 0 ? group.start : Math.max(0, round(group.start + later, 2)),
          interval: apart === 1 ? group.interval : round(group.interval * apart, 2),
        };
      }),
    ),
  };
}

export const sameGroup: GroupTweak = { size: 1, later: 0, apart: 1 };

const mixes = [...mixedPlans, ...upgradePlans];

type Check = {
  readonly kind:
    | 'one kind of tower wins'
    | 'few towers win'
    | 'too much money'
    | 'mix'
    | 'no upgrades'
    | 'crowd'
    | 'start';
  readonly plan: Plan;
  readonly share: number;
  readonly start: Start;
};

/** What building plans must not manage on any level, and what one of them must. `tests/unit/helpers/balance.ts` tests the same. */
const checks: readonly Check[] = [
  ...singleKindPlans.flatMap((plan): Check[] => [
    { kind: 'one kind of tower wins', plan, share: 1, start: 'when ready' },
    { kind: 'one kind of tower wins', plan, share: 1, start: 'early' },
  ]),
  ...fewTowersPlans.map(
    (plan): Check => ({ kind: 'few towers win', plan, share: 1, start: 'when ready' }),
  ),
  ...mixes.map((plan): Check => ({ kind: 'too much money', plan, share: 0, start: 'when ready' })),
  ...mixes.map((plan): Check => ({ kind: 'mix', plan, share: 1, start: 'when ready' })),
  ...mixedPlans.map(
    (plan): Check => ({ kind: 'no upgrades', plan, share: 1, start: 'when ready' }),
  ),
  ...mixedPlans.map((plan): Check => ({ kind: 'start', plan, share: 1, start: 'when ready' })),
  // Only the waves count here, whatever the plan.
  ...mixedPlans
    .slice(0, 1)
    .map((plan): Check => ({ kind: 'crowd', plan, share: 1, start: 'when ready' })),
];

/** The first waves, which must not need upgrades. */
const START = 4;

/** A game of a player, a measure of what some upgrades are worth, or a check of the building plans in a few games, on a level with a tweak. */
export interface Trial {
  readonly level: number;
  readonly changes: readonly Change[];
  readonly tweak: Tweak;
  readonly test:
    | { readonly player: PlayerName }
    | { readonly choice: Choice }
    | { readonly check: number };
  readonly seed: number;
}

/** The trials that check the building plans. */
export const checksOf = (trial: Omit<Trial, 'test'>): Trial[] =>
  checks.map((_, check) => ({ ...trial, test: { check } }));

/** The trial that checks only how many dinos come at once, which takes no games. */
export const crowdCheckOf = (trial: Omit<Trial, 'test'>): Trial => ({
  ...trial,
  test: { check: checks.findIndex(({ kind }) => kind === 'crowd') },
});

const CHECK_SEEDS = 5;

/** Whether the player won, or for a check whether the plan did what it is about. */
export interface TrialResult {
  readonly won: boolean;
  /** From 0 for a loss in the first wave, over 0.5 for a narrow win or loss, to 1 for a win with all lives. */
  readonly ease: number;
  /** For a measure of some upgrades, how many steps of ever tougher dinos were beaten with them. */
  readonly steps?: number;
}

/** This runs in the workers. */
export function workTrial({ level: index, changes, tweak, test, seed }: Trial): TrialResult {
  const def = levelsAtFirst[index];
  if (!def) throw new Error(`No level ${index}`);
  const level = withTweak(withChanges(def, changes), tweak);
  if ('player' in test) {
    const { won, lives, wave } = playAs(test.player, level, seed);
    const share = won ? 1 + lives / level.startingLives : (wave - 1) / level.waves.length;
    return { won, ease: share / 2 };
  }
  if ('choice' in test) {
    const { steps } = strengthOn(withOnly(level, test.choice), seed);
    return { won: false, ease: 0, steps };
  }
  const check = checks[test.check];
  if (!check) throw new Error(`No check ${test.check}`);
  const seeds = Array.from({ length: CHECK_SEEDS }, (_, i) => seed + i);
  const { kind, plan, start } = check;
  if (kind === 'crowd') {
    const limit = crowdLimitOf(level.id);
    return { won: level.waves.some((wave) => mostAtOnce(level, wave) > limit), ease: 0 };
  }
  if (kind === 'start') {
    const first = { ...level, waves: level.waves.slice(0, START) };
    const isEasy = (each: number) => play(first, plan, each).lives === level.startingLives;
    return { won: seeds.every(isEasy), ease: 0 };
  }
  const share = kind === 'too much money' ? (tooLittle[level.id] ?? 0.5) : check.share;
  const wins = (each: number) => play(level, plan, each, share, start).won;
  const isBad = kind !== 'mix' && kind !== 'too much money';
  return { won: isBad ? seeds.some(wins) : seeds.every(wins), ease: 0 };
}

/** Something wrong with a level. */
export interface Problem {
  readonly text: string;
  /** How many of the plans show it, from 0 to 1. */
  readonly size: number;
  /** Whether it must never be suggested, however well the players do. */
  readonly isForbidden?: boolean;
}

/** What is wrong with a level, from the results of `checksOf`. */
export function problemsOf(level: number, results: readonly boolean[]): Problem[] {
  const id = levelsAtFirst[level]?.id ?? '';
  const of = (kind: Check['kind']) => {
    const all = checks.flatMap((check, i) => (check.kind === kind ? [{ ...check, i }] : []));
    const did = all.filter(({ i }) => results[i]);
    return { did, size: did.length / all.length };
  };
  const [single, few, rich, basic] = [
    of('one kind of tower wins'),
    of('few towers win'),
    of('too much money'),
    of('no upgrades'),
  ];
  const names = [...new Set(single.did.map(({ plan }) => plan.name))];
  const share = Math.round(100 * (tooLittle[id] ?? 0.5));
  const isHard = isForSkilled(id);
  return [
    {
      text: `one kind of tower can win: ${names.join(', ')}`,
      size: single.size,
      isForbidden: true,
    },
    {
      text: `${few.did.length} plans can win with only a few towers`,
      size: isHard ? few.size : 0,
    },
    { text: `${rich.did.length} plans always win with ${share}% of the money`, size: rich.size },
    {
      text: 'it can be won without upgrades',
      size: isHard && basic.did.length > 1 ? basic.size : 0,
    },
    { text: 'too many dinos are on the map at once', size: of('crowd').size, isForbidden: true },
    { text: 'no mix of towers always wins', size: of('mix').did.length > 0 ? 0 : 1 },
    { text: `the first ${START} waves need upgrades`, size: of('start').did.length > 0 ? 0 : 1 },
  ].filter(({ size }) => size > 0);
}
