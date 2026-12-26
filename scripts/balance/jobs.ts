import { formsOf } from '../../src/sim/forms';
import type { LevelDef, TowerDef } from '../../src/sim/types';
import { branchesOf, type Strength, strengthOn, withOnly } from './branches';
import { type Change, withChanges } from './changes';
import { levelsAtFirst } from './levels';
import { mixedPlans, singleKindPlans, upgradePlans } from './plans';
import { type Plan, play, type Result } from './play';
import { type PlayerName, playAs } from './players';

/** Games of each building plan with all the money. */
export const SEEDS = 20;
/** Shares of the money earned that a plan tries to get by with, over a few games each. Smallest first. */
export const SHARES = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
const SHARE_SEEDS = 3;
export const branches = branchesOf(levelsAtFirst[0].towers);
export const plans = [...singleKindPlans, ...mixedPlans, ...upgradePlans];

/** Some games to play. Sent to a worker as plain data. */
interface CommonJob {
  readonly level: number;
  readonly changes: readonly Change[];
}
/** One game of a simulated player. */
export interface PlayerJob extends CommonJob {
  readonly player: PlayerName;
  readonly seed: number;
}
/** Several games that follow a building plan with all the money, or a search for the smallest share it needs. */
export interface PlanJob extends CommonJob {
  readonly plan: number;
  readonly search: boolean;
}
/** A branch to measure in some games. */
export interface BranchJob extends CommonJob {
  readonly branch: number;
  readonly seed: number;
  /** How many of the first steps are sure wins. */
  readonly skipped: number;
}
export type Job = PlayerJob | PlanJob | BranchJob;

/** Several games that spent a share of the money earned. */
export interface Tried {
  readonly share: number;
  readonly results: readonly Result[];
}

/** All that decides how a job's games go, apart from the code. */
type Input =
  | { readonly level: LevelDef; readonly player: PlayerName; readonly seed: number }
  | { readonly level: LevelDef; readonly plan: Plan; readonly search: boolean }
  | { readonly level: LevelDef; readonly seed: number; readonly skipped: number };

function inputOf(job: Job): Input {
  const def = levelsAtFirst[job.level];
  if (!def) throw new Error(`No level ${job.level}`);
  const level = withChanges(def, job.changes);
  if ('player' in job) return { level, player: job.player, seed: job.seed };
  if ('plan' in job) {
    const plan = plans[job.plan];
    if (!plan) throw new Error(`No plan ${job.plan}`);
    return { level: withOnlyNeeded(level, plan), plan, search: job.search };
  }
  const branch = branches[job.branch];
  if (!branch) throw new Error(`No branch ${job.branch}`);
  return { level: withOnly(level, branch), seed: job.seed, skipped: job.skipped };
}

/** Jobs with the same text have the same result, as long as the code stays the same. */
export const describeJob = (job: Job) => JSON.stringify(inputOf(job));

/** Works on a job. This runs in the workers. It uses nothing but the input, or `describeJob` would miss it. */
export function work(job: Job): Result | readonly Tried[] | Strength {
  const input = inputOf(job);
  if ('player' in input) return playAs(input.player, input.level, input.seed);
  if ('plan' in input) return playPlan(input.level, input.plan, input.search);
  return strengthOn(input.level, input.seed, input.skipped);
}

/**
 * The same level with only what matters to the plan, so that it is not played again when another tower changes. Of a
 * tower that it does not buy, that is the range, which counts when it picks an object to clear.
 */
function withOnlyNeeded(level: LevelDef, { buy }: Plan): LevelDef {
  const isBought = (def: TowerDef) => formsOf(def).some(({ id }) => buy.includes(id));
  const trimmed = ({ upgrades = [], ...def }: TowerDef): TowerDef => ({
    ...def,
    upgrades: upgrades.filter(isBought).map(trimmed),
  });
  const idle = ({ id, range }: TowerDef): TowerDef => ({
    id,
    range,
    name: id,
    description: '',
    cost: 0,
    attack: { kind: 'slow', slowPercent: 0 },
  });
  return {
    ...level,
    towers: level.towers.map((def) => (isBought(def) ? trimmed(def) : idle(def))),
  };
}

/** Plays a plan's games. */
function playPlan(level: LevelDef, plan: Plan, search: boolean): readonly Tried[] {
  const attempt = (share: number, seeds: number): Tried => ({
    share,
    results: Array.from({ length: seeds }, (_, seed) => play(level, plan, seed, share)),
  });
  if (!search) return [attempt(1, SEEDS)];
  // From the smallest one up, until the plan always wins. Those that lose end early, so they take little time.
  const tried: Tried[] = [];
  for (const share of SHARES) {
    const next = attempt(share, SHARE_SEEDS);
    tried.push(next);
    if (isAlwaysWon(next.results)) break;
  }
  return tried;
}

export const isAlwaysWon = (results: readonly Result[]) => results.every(({ won }) => won);
