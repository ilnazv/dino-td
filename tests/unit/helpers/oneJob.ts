import { describe, expect, it } from 'vitest';
import {
  type Crowd,
  catapultPlan,
  crowds,
  shareOfBasics,
  spearPlan,
  tarPlans,
} from '../../../scripts/balance/oneJob';
import { catapult, spearThrower, tarSprayer } from '../../../src/data/towers';
import type { TowerDef } from '../../../src/sim/types';

/** An upgrade clearly beats basic towers if it needs at most this share of their money. */
const CLEARLY_BETTER = 0.8;

const [harpooner, huntingPair, poisonSpears] = spearThrower.upgrades;
const [bigBoulder, stoneNet, hornetNest] = catapult.upgrades;
const [tarPool, boilingLava, bitterBrew] = tarSprayer.upgrades;
/** The crowd that each branch is for, and some that basic towers are at least as good against. */
const jobs: readonly {
  readonly first: (
    | typeof spearThrower.upgrades
    | typeof catapult.upgrades
    | typeof tarSprayer.upgrades
  )[number];
  readonly plan: typeof spearPlan | typeof tarPlans;
  readonly job: Crowd;
  readonly others: readonly Crowd[];
}[] = [
  {
    first: harpooner,
    plan: spearPlan,
    job: 'triceratops',
    others: ['raptor', 'compy'],
  },
  {
    first: huntingPair,
    plan: spearPlan,
    job: 'stegosaurus',
    others: ['pachycephalosaurus', 'triceratops'],
  },
  {
    first: poisonSpears,
    plan: spearPlan,
    job: 'pachycephalosaurus',
    others: ['raptor', 'compy'],
  },
  { first: bigBoulder, plan: catapultPlan, job: 'herd', others: ['raptor', 'compy'] },
  { first: stoneNet, plan: catapultPlan, job: 'compy', others: ['herd', 'pachycephalosaurus'] },
  {
    first: hornetNest,
    plan: catapultPlan,
    job: 'parasaurolophus',
    others: ['herd', 'broodMother'],
  },
  { first: tarPool, plan: tarPlans, job: 'raptor', others: ['triceratops', 'broodMother'] },
  {
    first: boilingLava,
    plan: tarPlans,
    job: 'compysAndStegosaurus',
    others: ['triceratops', 'broodMother'],
  },
  { first: bitterBrew, plan: tarPlans, job: 'herd', others: ['compy', 'raptor'] },
];

/** Every upgrade, and the plan that buys it. */
export const upgrades = jobs.flatMap(({ first, plan, ...rest }) => [
  { name: first.name, first, plan: plan(first.id), branch: first.branch, ...rest },
  {
    name: first.upgrades[0].name,
    first,
    plan: plan(first.id, first.upgrades[0].id),
    branch: first.branch,
    ...rest,
  },
]);

const isCrowd = (id: string): id is Crowd => id in crowds;

/**
 * Tests the upgrades of one tower. Each tower has a file of its own, so that they run at the same time.
 * Each test plays many waves, which can take a while on a busy computer.
 */
export function testOneJob(tower: TowerDef): void {
  const own = upgrades.filter(({ first }) => tower.upgrades?.some(({ id }) => id === first.id));

  describe.each(own)('for the same money, $name', { timeout: 180_000 }, (upgrade) => {
    const { plan, branch, job, others } = upgrade;

    it('is tried on the dino it is for', () => {
      expect(branch.goodAgainst).toContain(crowds[job][0].enemy.id);
    });

    // One test for each, as together they can take minutes.
    it.each([...new Set([job, ...branch.goodAgainst])])(
      'clearly beats basic towers against %s',
      (id) => {
        if (!isCrowd(id)) throw new Error(`There is no crowd of ${id}`);
        expect(shareOfBasics(plan, id), id).toBeLessThanOrEqual(CLEARLY_BETTER);
      },
    );

    it('is no better than basic towers against at least two other kinds', () => {
      for (const id of others) expect(shareOfBasics(plan, id), id).toBeGreaterThanOrEqual(1);
    });
  });
}
