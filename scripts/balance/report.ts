import { levels } from '../../src/data/levels';
import { formsOf } from '../../src/sim/forms';
import type { LevelDef } from '../../src/sim/types';
import { branchesOf, type Strength, strengthOn, withOnly } from './branches';
import { type Change, parseChanges, withChanges } from './changes';
import { mixedPlans, singleKindPlans, upgradePlans } from './plans';
import { play, type Result } from './play';
import { type PlayerName, playAs, playerNames } from './players';
import { judge, LEEWAY, targets } from './targets';

const SEEDS = 20;
/** The expert tries out so much that fewer games have to do. */
const EXPERT_SEEDS = 10;
/** Shares of the money earned that a plan tries to get by with, over a few games each. Smallest first. */
const SHARES = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
const SHARE_SEEDS = 3;
/** A wave is survived if it costs no more lives than this on average. */
const FEW_LIVES = 1;
/** Asks for the report on branches. */
const BRANCHES = 'branches';
const BRANCH_SEEDS = 6;
const branches = branchesOf(levels[0].towers);
const plans = [...singleKindPlans, ...mixedPlans, ...upgradePlans];

/** Some games to play. Sent to a worker as plain data. */
interface CommonJob {
  readonly level: number;
  readonly changes: readonly Change[];
}
/** One game of a simulated player. */
interface PlayerJob extends CommonJob {
  readonly player: PlayerName;
  readonly seed: number;
}
/** Several games that follow a building plan with all the money, or a search for the smallest share it needs. */
interface PlanJob extends CommonJob {
  readonly plan: number;
  readonly search: boolean;
}
/** Several games that spent a share of the money earned. */
interface Tried {
  readonly share: number;
  readonly results: readonly Result[];
}

/** A branch to measure in some games. */
interface BranchJob extends CommonJob {
  readonly branch: number;
  readonly seed: number;
  /** How many of the first steps are sure wins. */
  readonly skipped: number;
}

function levelOf({ level, changes }: CommonJob): LevelDef {
  const def = levels[level];
  if (!def) throw new Error(`No level ${level}`);
  return withChanges(def, changes);
}

/** Works on a job. This runs in the workers. */
export function work(job: PlayerJob | PlanJob | BranchJob): Result | readonly Tried[] | Strength {
  if ('player' in job) return playAs(job.player, levelOf(job), job.seed);
  if ('plan' in job) return playPlan(job);
  const branch = branches[job.branch];
  if (!branch) throw new Error(`No branch ${job.branch}`);
  return strengthOn(withOnly(levelOf(job), branch), job.seed, job.skipped);
}

/** Plays a plan's games. */
function playPlan(job: PlanJob): readonly Tried[] {
  const level = levelOf(job);
  const plan = plans[job.plan];
  if (!plan) throw new Error(`No plan ${job.plan}`);
  const attempt = (share: number, seeds: number): Tried => ({
    share,
    results: Array.from({ length: seeds }, (_, seed) => play(level, plan, seed, share)),
  });
  if (!job.search) return [attempt(1, SEEDS)];
  // From the smallest one up, until the plan always wins. Those that lose end early, so they take little time.
  const tried: Tried[] = [];
  for (const share of SHARES) {
    const next = attempt(share, SHARE_SEEDS);
    tried.push(next);
    if (isAlwaysWon(next.results)) break;
  }
  return tried;
}

/** Shares jobs out over the workers. The results of `work` are in the order of the jobs. */
interface WorkAll {
  (jobs: readonly PlayerJob[]): Promise<Result[]>;
  (jobs: readonly PlanJob[]): Promise<(readonly Tried[])[]>;
  (jobs: readonly BranchJob[]): Promise<Strength[]>;
}
type Versions = readonly (readonly Change[])[];

/**
 * Prints how each simulated player and each building plan does over several games of every level. With
 * changed numbers, such as `triceratops.health=200`, it shows the results before and after the change. With
 * `branches` it compares the branches of each tower instead.
 */
export async function report(args: readonly string[], workAll: WorkAll): Promise<void> {
  const changes = parseChanges(
    args.filter((arg) => arg !== BRANCHES),
    levels[0],
  );
  const versions = changes.length > 0 ? [[], changes] : [[]];
  if (changes.length > 0) console.log('Results are shown before → after the changes.\n');
  if (args.includes(BRANCHES)) return reportBranches(versions, workAll);
  await reportPlayers(versions, workAll);
  await reportPlans(versions, workAll);
}

async function reportBranches(versions: Versions, workAll: WorkAll): Promise<void> {
  const without = levels.flatMap((_, level) =>
    versions.flatMap((changes) =>
      Array.from(
        { length: BRANCH_SEEDS },
        (_, seed): BranchJob => ({ branch: 0, level, changes, seed, skipped: 0 }),
      ),
    ),
  );
  const base = await workAll(without);
  // What is won without losing a life and without upgrades is a sure win with some. One step less, to be safe.
  const upgraded = branches.slice(1).flatMap((_, i) =>
    without.map(
      (job, k): BranchJob => ({
        ...job,
        branch: i + 1,
        skipped: Math.max(0, (base[k]?.sureWins ?? 0) - 1),
      }),
    ),
  );
  const jobs = [...without, ...upgraded];
  const results = [...base, ...(await workAll(upgraded))];
  const strengthOf = (branch: number, level: number, changes: readonly Change[]) => {
    const own = results.filter((_, i) => {
      const job = jobs[i];
      return job?.branch === branch && job.level === level && job.changes === changes;
    });
    return own.reduce((sum, { steps }) => sum + steps, 0) / own.length;
  };

  console.log(
    'Branches: how many steps of ever tougher dinos an expert beats who may only upgrade one',
  );
  console.log(
    `tower, along one branch. An average of ${BRANCH_SEEDS} games each. A star marks the tower's best.`,
  );
  console.table(
    branches.map(({ tower, name }, branch) => {
      const cell = (level: number) =>
        versions
          .map((changes) => {
            const strength = strengthOf(branch, level, changes);
            const beats = (i: number) => strengthOf(i, level, changes) <= strength;
            const isBest =
              tower !== null && branches.every((rival, i) => rival.tower !== tower || beats(i));
            return `${strength.toFixed(1)}${isBest ? ' *' : ''}`;
          })
          .join(' → ');
      return {
        tower: tower ?? '',
        branch: name,
        ...Object.fromEntries(levels.map(({ name }, level) => [name, cell(level)])),
      };
    }),
  );
}

async function reportPlayers(versions: Versions, workAll: WorkAll): Promise<void> {
  const seedsOf = (player: PlayerName) => (player === 'expert' ? EXPERT_SEEDS : SEEDS);
  // The expert's games take longest, so they come first to keep every processor core busy to the end.
  const jobs = [...playerNames]
    .reverse()
    .flatMap((player) =>
      levels.flatMap((_, level) =>
        versions.flatMap((changes) =>
          Array.from({ length: seedsOf(player) }, (_, seed) => ({ player, level, changes, seed })),
        ),
      ),
    );
  const results = await workAll(jobs);

  console.log(`Players: share of ${SEEDS} games won, or ${EXPERT_SEEDS} for the expert.`);
  console.log(`A result within ${LEEWAY} points of the target is on target.`);
  console.table(
    levels.map(({ id, name }, level) => {
      const cell = (player: PlayerName) => {
        const shares = versions.map((changes) => {
          const games = results.filter((_, i) => {
            const job = jobs[i];
            return job?.player === player && job.level === level && job.changes === changes;
          });
          return Math.round((100 * wins(games)) / games.length);
        });
        const target = targets[id]?.[player];
        const won = shares.map((share) => `${share}%`).join(' → ');
        if (target === undefined) return won;
        return `${won} (target ${target}%): ${judge(shares.at(-1) ?? 0, target)}`;
      };
      return {
        level: name,
        ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
      };
    }),
  );

  console.log('\nObjects cleared per game on average.');
  console.table(
    levels.map(({ name }, level) => {
      const cell = (player: PlayerName) =>
        versions
          .map((changes) => {
            const games = results.filter((_, i) => {
              const job = jobs[i];
              return job?.player === player && job.level === level && job.changes === changes;
            });
            return (games.reduce((sum, game) => sum + game.cleared, 0) / games.length).toFixed(1);
          })
          .join(' → ');
      return {
        level: name,
        ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
      };
    }),
  );

  console.log('\nUpgrades bought per game on average, over all levels.');
  const upgrades = levels[0].towers.flatMap((tower) => formsOf(tower).slice(1));
  console.table(
    upgrades.map(({ id, name }) => {
      const cell = (player: PlayerName) =>
        versions
          .map((changes) => {
            const games = results.filter(
              (_, i) => jobs[i]?.player === player && jobs[i]?.changes === changes,
            );
            const bought = games.flatMap((game) => game.upgrades).filter((each) => each === id);
            return (bought.length / games.length).toFixed(1);
          })
          .join(' → ');
      return {
        upgrade: name,
        ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
      };
    }),
  );
}

async function reportPlans(versions: Versions, workAll: WorkAll): Promise<void> {
  const jobs = levels.flatMap((_, level) =>
    plans.flatMap((_, plan) =>
      // One kind of tower loses even with all the money.
      (isMixed(plan) ? [false, true] : [false]).flatMap((search) =>
        versions.map((changes) => ({ level, plan, search, changes })),
      ),
    ),
  );
  const results = await workAll(jobs);

  console.log(`\nBuilding plans: ${SEEDS} games each, on the best tiles and spending at once.`);
  console.log(
    'Money needed: the smallest share of the money earned with which a plan still always wins, or gets',
  );
  console.log(
    `through a wave losing at most ${FEW_LIVES} life. The lower, the more money is to spare.`,
  );
  const games = jobs.flatMap((job, i) =>
    (results[i] ?? []).map((tried): Games => ({ ...job, ...tried })),
  );
  levels.forEach(({ name, waves }, level) => {
    /** Shows a number for each version of the game, before and after the changes. */
    const cell = (show: (games: readonly Games[]) => number | string) =>
      versions
        .map((changes) => show(games.filter((g) => g.level === level && g.changes === changes)))
        .join(' → ');
    console.log(`\n${name}`);
    console.table(
      plans.map((plan, index) => {
        const own = (games: readonly Games[]) => games.filter((g) => g.plan === index);
        const withAll = (show: (results: readonly Result[]) => number) =>
          cell((games) => show(own(games).find(({ share }) => share === 1)?.results ?? []));
        return {
          plan: plan.name,
          won: withAll(wins),
          'lives left': withAll(averageOf('lives')),
          'last wave': withAll(averageOf('wave')),
          'money needed': cell((games) => smallestShare(own(games), isAlwaysWon)),
        };
      }),
    );
    console.table(
      waves.map((_, wave) => ({
        wave: wave + 1,
        'money earned before it': cell((games) => mostEarned(games, wave)),
        'money needed by the best mix': cell((games) =>
          smallestShare(
            games.filter(({ plan }) => isMixed(plan)),
            (results) => livesLostIn(results, wave) <= FEW_LIVES,
          ),
        ),
      })),
    );
  });
}

type Games = PlanJob & Tried;

const isMixed = (plan: number) => plan >= singleKindPlans.length;

/** The smallest share of the money with which some plan did well enough. */
function smallestShare(
  games: readonly Games[],
  wellEnough: (results: readonly Result[]) => boolean,
): string {
  const shares = games.filter(({ results }) => wellEnough(results)).map(({ share }) => share);
  if (shares.length === 0) return 'more than all';
  const percent = Math.round(Math.min(...shares) * 100);
  return percent <= Math.round(Math.min(...SHARES) * 100) ? `up to ${percent}%` : `${percent}%`;
}

/** What a player who defeats every dino so far has earned, starting money included. */
function mostEarned(games: readonly Games[], wave: number): number {
  return Math.max(...games.flatMap((g) => g.results.map(({ waves }) => waves[wave]?.earned ?? 0)));
}

/** Lives lost in this wave on average. A game that ended before it counts as losing them all. */
function livesLostIn(results: readonly Result[], wave: number): number {
  const lost = results.map(({ waves }) => waves[wave]?.livesLost ?? Number.POSITIVE_INFINITY);
  return lost.reduce((sum, lives) => sum + lives, 0) / lost.length;
}

const wins = (results: readonly Result[]) => results.filter(({ won }) => won).length;

const isAlwaysWon = (results: readonly Result[]) => wins(results) === results.length;

const averageOf = (field: 'lives' | 'wave') => (results: readonly Result[]) =>
  Math.round((results.reduce((sum, result) => sum + result[field], 0) / results.length) * 10) / 10;
