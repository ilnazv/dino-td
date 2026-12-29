import { createRng, type Rng } from '../../src/sim/rng';
import type { LevelDef } from '../../src/sim/types';
import { lessonsOf } from './branches';
import { type Change, withChanges } from './changes';
import { levelsAtFirst } from './levels';
import type { Workers } from './memory';
import { type PlayerName, playerNames } from './players';
import { describeRange, judge, type Range, targets } from './targets';
import {
  checksOf,
  type Problem,
  problemsOf,
  type Trial,
  type TrialResult,
  type Tweak,
  withTweak,
} from './trials';

/** How long to look for better numbers for a level at most. */
export const SEARCH_MINUTES = 3;
/** Rounds in a row without any better numbers after which it stops looking. */
const PATIENCE = 12;
const TRY_LONGER =
  'Not everything is on target. A longer search, such as minutes=5, may find more.';
/** Tweaks that are tried at once, each a small step from the best one so far. */
const TRIES = 12;
/** So many of them get a closer look. */
const FINALISTS = 3;
type Counts = Readonly<Partial<Record<PlayerName, number>>>;
/** Games for each player at first sight, in the closer look, and to check the result. */
const FIRST_GAMES: Counts = { beginner: 20, casual: 20, experienced: 10 };
const CLOSER_GAMES: Counts = { beginner: 60, casual: 60, experienced: 40 };
const FINAL_GAMES: Counts = { experienced: 100, casual: 100, beginner: 100 };
/** Games with and without each upgrade that the level teaches, against ever tougher dinos. They take long. */
const LESSON_GAMES = 4;
const FINAL_LESSON_GAMES = 12;
/** An upgrade helps if players beat so many more steps with it. */
const HELPS = 0.3;
/** So many more are safe, as other games may go worse. */
const HELPS_SAFELY = 0.5;
/** Percentage points from either end of a range that it should keep away, as other games may go worse. */
const CLOSE = 5;
/** The checks use the seeds of `balance.test.ts`, which the suggested numbers have to pass. */
const TEST_SEED = 1;
/** Far from the seeds of the search, so that the result is not just lucky there. */
const FINAL_SEED = 1_000_000;

/** How bad a problem is at least, and how much worse at most, next to a share of games that is 100 points off. */
const PROBLEM = 0.15;
const BIG_PROBLEM = 0.3;
/** How bad an upgrade is that the level teaches and that does not help at all. */
const USELESS = 0.15;
/** How much more a distance counts at most if games that should be lost are won easily, or the other way round. */
const TOO_CLEAR = 1;
/** How bad a change of everything by 100% is. It keeps changes small. */
const EFFORT = 0.04;
/** A tweak has to be this much better, or it could be luck. */
const CLEARLY = 0.01;
/** The suggested changes have to be this much better in games that the search has not seen. */
const WORTH_IT = 0.05;
/** At first sight a tweak may be this much worse, as it may solve a problem that only shows later. */
const SLACK = 0.05;

type Level = {
  readonly def: LevelDef;
  readonly index: number;
  readonly changes: readonly Change[];
};

/** No change at all. */
export function noTweak({ waves }: LevelDef): Tweak {
  return { money: 0, pay: 0, sizes: waves.map(() => 1) };
}

/** How much a tweak changes, where 1 is about everything by 100%. */
export function effortOf({ startingMoney }: LevelDef, tweak: Tweak): number {
  const sizes = tweak.sizes.reduce((sum, each) => sum + Math.abs(each - 1), 0);
  return Math.abs(tweak.money) / startingMoney + Math.abs(tweak.pay) / 50 + sizes;
}

/** The tweak with a small random step, which now and then undoes a change. */
export function mutate(level: LevelDef, tweak: Tweak, rng: Rng): Tweak {
  const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)] as T;
  if (rng() < 0.2) return pick([...undone(tweak), tweak]);
  const chance = rng();
  if (chance < 0.15) {
    const money = tweak.money + pick([-100, -50, -25, 25, 50, 100]);
    return level.startingMoney + money >= 100 ? { ...tweak, money } : tweak;
  }
  if (chance < 0.3) {
    const pay = tweak.pay + pick([-10, -5, 5, 10]);
    return Math.min(...level.waveRewards) + pay >= 0 ? { ...tweak, pay } : tweak;
  }
  // Mostly later waves, as they decide more games.
  const from = Math.floor(Math.sqrt(rng()) * level.waves.length);
  const onlyOne = rng() < 0.5;
  const times = pick([0.7, 0.8, 0.9, 0.95, 1.05, 1.1, 1.25, 1.4]);
  const sizes = tweak.sizes.map((each, i) =>
    i === from || (i > from && !onlyOne)
      ? Math.min(3, Math.max(0.3, Math.round(each * times * 20) / 20))
      : each,
  );
  return { ...tweak, sizes };
}

/** The tweak with each of its changes undone, one at a time. */
export function undone(tweak: Tweak): Tweak[] {
  return [
    ...(tweak.money === 0 ? [] : [{ ...tweak, money: 0 }]),
    ...(tweak.pay === 0 ? [] : [{ ...tweak, pay: 0 }]),
    ...tweak.sizes.flatMap((each, i) =>
      each === 1 ? [] : [{ ...tweak, sizes: tweak.sizes.with(i, 1) }],
    ),
  ];
}

type Games = readonly TrialResult[];

const percentOf = (games: Games) =>
  Math.round((100 * games.filter(({ won }) => won).length) / games.length);

/**
 * How far a player is from the target, as a share of all games. Well inside the range counts as 0. Further away it also counts
 * how clearly the games were won or lost, which shows the way when all of them are.
 */
export function missOf(games: Games, [least, most]: Range): number {
  const won = percentOf(games);
  // Nobody can win less than nothing or more than everything, so there is no need to keep away from that.
  const low = least === 0 ? 0 : least + CLOSE;
  const high = most === 100 ? 100 : most - CLOSE;
  const away = won < low ? won - low : Math.max(0, won - high);
  const miss = Math.abs(away) / 100;
  if (miss <= 0) return 0;
  const ease = games.reduce((sum, game) => sum + game.ease, 0) / games.length;
  // Grows with the distance, or a single game more could make a big difference.
  return miss * (1 + TOO_CLEAR * (away > 0 ? ease : 1 - ease));
}

/** How bad it is that an upgrade which the level teaches lets players beat only so many more steps. */
export const uselessness = (gain: number): number =>
  USELESS * Math.min(2, Math.max(0, 1 - gain / HELPS_SAFELY));

/** How many steps players beat without and with an upgrade that the level teaches. */
interface Learned {
  readonly upgrade: string;
  readonly without: number;
  readonly with: number;
}
const gainOf = (learned: Learned) => learned.with - learned.without;
const helps = (learned: Learned) => gainOf(learned) >= HELPS;

/** What is known about a tweak so far. */
class Candidate {
  readonly games = new Map<PlayerName, Games>();
  problems: readonly Problem[] | null = null;
  learned: readonly Learned[] | null = null;

  constructor(
    readonly tweak: Tweak,
    private readonly level: Level,
  ) {}

  /** How bad it is, where 0 is perfect and no change at all. With `counts` it only looks at these first games. */
  loss(counts?: Counts): number {
    return EFFORT * effortOf(this.level.def, this.tweak) + this.miss(counts);
  }

  private miss(counts?: Counts): number {
    let loss = 0;
    for (const [player, games] of this.games) {
      const target = targets[this.level.def.id]?.[player];
      const seen = counts ? games.slice(0, counts[player] ?? 0) : games;
      if (target !== undefined && seen.length > 0) loss += missOf(seen, target);
    }
    if (counts) return loss;
    for (const { size } of this.problems ?? []) loss += PROBLEM + BIG_PROBLEM * size;
    for (const learned of this.learned ?? []) loss += uselessness(gainOf(learned));
    return loss;
  }

  /** Whether nothing is wrong, as the report judges it. */
  get isOnTarget(): boolean {
    const judged = [...this.games].map(([player, games]) => {
      const target = targets[this.level.def.id]?.[player];
      return target === undefined ? 'on target' : judge(percentOf(games), target);
    });
    return (
      this.problems?.length === 0 &&
      judged.every((each) => each === 'on target') &&
      (this.learned ?? []).every(helps)
    );
  }

  /** Whether it breaks a limit that no suggestion may break. */
  get isForbidden(): boolean {
    return this.problems?.some(({ isForbidden }) => isForbidden) ?? false;
  }

  /** Whether nothing could be better. */
  get isGood(): boolean {
    return this.problems?.length === 0 && this.miss() === 0;
  }
}

/** Plays games with these candidates until each player has played so many, and the checks if asked for. */
async function examine(
  { index: level, changes }: Level,
  candidates: readonly Candidate[],
  seed: number,
  counts: Counts,
  workers: Workers,
  withChecks = false,
): Promise<void> {
  const trials: Trial[] = [];
  const takers: ((results: Games) => void)[] = [];
  /** Adds trials, and what to do with their results. */
  const add = (own: readonly Trial[], take: (results: Games) => void) => {
    const first = trials.length;
    trials.push(...own);
    takers.push((results) => take(results.slice(first, first + own.length)));
  };
  // The first counts are the slowest games, which start first to keep every processor core busy to the end.
  for (const [name, count] of Object.entries(counts)) {
    const player = name as PlayerName;
    for (const { tweak, games } of candidates) {
      const known = games.get(player) ?? [];
      const missing = Array.from({ length: Math.max(0, count - known.length) }, (_, i) => ({
        ...{ level, changes, tweak },
        test: { player },
        seed: seed + known.length + i,
      }));
      add(missing, (results) => games.set(player, [...known, ...results]));
    }
  }
  if (withChecks)
    for (const candidate of candidates)
      add(checksOf({ level, changes, tweak: candidate.tweak, seed: TEST_SEED }), (results) => {
        candidate.problems = problemsOf(
          level,
          results.map(({ won }) => won),
        );
      });
  const results: TrialResult[] = [];
  await workers(trials, (index, result) => {
    results[index] = result as TrialResult;
  });
  for (const take of takers) take(results);
}

/** Measures whether the upgrades that the level teaches help with each of these candidates. */
async function examineLessons(
  { def, index: level, changes }: Level,
  candidates: readonly Candidate[],
  seed: number,
  games: number,
  workers: Workers,
): Promise<void> {
  const lessons = lessonsOf(def);
  const choices = new Map(
    lessons.flatMap((one) => [one.without, one.with]).map((c) => [c.name, c]),
  );
  const trials = candidates.flatMap(({ tweak }) =>
    [...choices.values()].flatMap((choice) =>
      Array.from(
        { length: games },
        (_, i): Trial => ({ level, changes, tweak, test: { choice }, seed: seed + i }),
      ),
    ),
  );
  const results: number[] = [];
  await workers(trials, (index, result) => {
    results[index] = (result as TrialResult).steps ?? 0;
  });
  const names = [...choices.keys()];
  candidates.forEach((candidate, i) => {
    const steps = (name: string) => {
      const first = (i * names.length + names.indexOf(name)) * games;
      return results.slice(first, first + games).reduce((sum, each) => sum + each, 0) / games;
    };
    candidate.learned = lessons.map((one) => ({
      upgrade: one.with.name,
      without: steps(one.without.name),
      with: steps(one.with.name),
    }));
  });
}

/** Looks for small changes that bring every player close to the targets, and prints them. */
export async function suggest(
  index: number,
  changes: readonly Change[],
  workers: Workers,
  minutes = SEARCH_MINUTES,
): Promise<void> {
  const own = levelsAtFirst[index];
  if (!own) throw new Error(`No level ${index}`);
  const def = withChanges(own, changes);
  const level: Level = { def, index, changes };
  /** Plays many games that the search has not seen. */
  const verify = async (tweak: Tweak) => {
    const candidate = new Candidate(tweak, level);
    await examine(level, [candidate], FINAL_SEED, FINAL_GAMES, workers, true);
    await examineLessons(level, [candidate], FINAL_SEED, FINAL_LESSON_GAMES, workers);
    return candidate;
  };

  console.log(`\n${def.name}`);
  const before = await verify(noTweak(def));
  if (before.isOnTarget) {
    print(def.id, [before]);
    console.log('Everything is on target, so there is nothing to change.');
    return;
  }
  console.log(`Looking for better numbers for up to ${minutes} minutes.`);
  const best = await search(level, minutes, workers);
  const changed = describeTweak(def, best);
  const after = changed.length > 0 ? await verify(best) : before;
  if (after.isForbidden || after.loss() > before.loss() - WORTH_IT) {
    print(def.id, [before]);
    console.log('Found nothing that is clearly better.');
    console.log(TRY_LONGER);
    return;
  }
  print(def.id, [before, after]);
  console.log(`Suggested changes, which are not made in the game's files:`);
  for (const line of changed) console.log(`- ${line}`);
  if (!after.isOnTarget) console.log(TRY_LONGER);
}

async function search(level: Level, minutes: number, workers: Workers): Promise<Tweak> {
  const rng = createRng(1);
  const end = Date.now() + minutes * 60_000;
  let seed = 0;
  let best = new Candidate(noTweak(level.def), level);
  /** Plays other games with the best one, so that it does not stay the best by luck. */
  const refresh = async () => {
    seed += 1000;
    best = new Candidate(best.tweak, level);
    await examine(level, [best], seed, CLOSER_GAMES, workers, true);
    await examineLessons(level, [best], seed, LESSON_GAMES, workers);
  };
  /** Moves on to the best of the tweaks, if it is better than the best so far by more than this. */
  const advance = async (tweaks: readonly Tweak[], by: number): Promise<boolean> => {
    const all = tweaks.map((tweak) => new Candidate(tweak, level));
    await examine(level, all, seed, FIRST_GAMES, workers);
    const enough = best.loss(FIRST_GAMES) + SLACK;
    const finalists = all
      .filter((one) => one.loss() < enough)
      .sort((a, b) => a.loss() - b.loss())
      .slice(0, FINALISTS);
    await examine(level, finalists, seed, CLOSER_GAMES, workers, true);
    const limit = best.loss() - by;
    // What a level teaches takes long to measure and only adds to the loss, so it is left for those that could win.
    const rivals = finalists.filter(
      (one) => one.loss() < limit && (best.isForbidden || !one.isForbidden),
    );
    if (rivals.length === 0) return false;
    await examineLessons(level, rivals, seed, LESSON_GAMES, workers);
    const [closest] = rivals.sort((a, b) => a.loss() - b.loss());
    if (!closest || closest.loss() >= limit) return false;
    best = closest;
    return true;
  };

  await refresh();
  let rounds = 0;
  for (let idle = 0; idle < PATIENCE && Date.now() < end && !best.isGood; rounds++) {
    const tweaks = Array.from({ length: TRIES }, (_, i) => {
      const step = mutate(level.def, best.tweak, rng);
      // Bigger steps too, as sometimes only two changes together help.
      return i % 2 === 0 ? mutate(level.def, step, rng) : step;
    });
    const isBetter = await advance(tweaks, CLEARLY);
    idle = isBetter ? 0 : idle + 1;
    if (!isBetter) await refresh();
  }
  console.log(`Tried ${rounds * TRIES} versions.`);

  // Leaves out what makes no clear difference.
  for (let i = 0; i < 6; i++) {
    const tweaks = undone(best.tweak);
    if (tweaks.length === 0 || !(await advance(tweaks, -CLEARLY))) break;
  }
  return best.tweak;
}

/** Shows how the players do, before and after the changes, and what is still wrong. */
function print(id: string, versions: readonly Candidate[]): void {
  console.table(
    playerNames.map((player) => {
      const shares = versions.map(({ games }) => percentOf(games.get(player) ?? []));
      const target = targets[id]?.[player];
      return {
        player,
        'games won': shares.map((share) => `${share}%`).join(' → '),
        ...(target !== undefined && {
          target: describeRange(target),
          result: judge(shares.at(-1) ?? 0, target),
        }),
      };
    }),
  );
  const taught = versions.at(-1)?.learned ?? [];
  if (taught.length > 0)
    console.table(
      taught.map(({ upgrade }, i) => {
        const cell = (field: 'without' | 'with') =>
          versions.map(({ learned }) => learned?.[i]?.[field].toFixed(1)).join(' → ');
        const last = taught[i];
        return {
          'taught upgrade': upgrade,
          'steps beaten without it': cell('without'),
          'steps beaten with it': cell('with'),
          result: last && helps(last) ? 'helps' : 'does not help',
        };
      }),
    );
  for (const { text } of versions.at(-1)?.problems ?? []) console.log(`Problem: ${text}.`);
}

/** The changes in words, with the numbers as they are in `data/`. */
export function describeTweak(level: LevelDef, tweak: Tweak): string[] {
  const after = withTweak(level, tweak);
  const lines: string[] = [];
  if (after.startingMoney !== level.startingMoney)
    lines.push(`money at the start: ${level.startingMoney} → ${after.startingMoney}`);
  if (tweak.pay !== 0)
    lines.push(
      `money for the waves: ${level.waveRewards.join(', ')} → ${after.waveRewards.join(', ')}`,
    );
  level.waves.forEach((wave, i) => {
    const groups = wave.flatMap(({ enemy, count }, k) => {
      const now = after.waves[i]?.[k]?.count ?? count;
      return now === count ? [] : [`${enemy.name} ${count} → ${now}`];
    });
    if (groups.length > 0) lines.push(`dinos in wave ${i + 1}: ${groups.join(', ')}`);
  });
  return lines;
}
