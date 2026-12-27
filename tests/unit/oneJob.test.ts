import { describe, expect, it } from 'vitest';
import {
  type Crowd,
  catapultPlan,
  crowds,
  shareOfBasics,
  spearPlan,
  tarPlans,
} from '../../scripts/balance/oneJob';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';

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
    others: ['raptor', 'pachycephalosaurus'],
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
    others: ['raptor', 'triceratops'],
  },
  { first: bigBoulder, plan: catapultPlan, job: 'herd', others: ['raptor', 'compy'] },
  { first: stoneNet, plan: catapultPlan, job: 'compy', others: ['herd', 'pachycephalosaurus'] },
  {
    first: hornetNest,
    plan: catapultPlan,
    job: 'parasaurolophus',
    others: ['herd', 'broodMother'],
  },
  { first: tarPool, plan: tarPlans, job: 'raptor', others: ['stegosaurus', 'broodMother'] },
  {
    first: boilingLava,
    plan: tarPlans,
    job: 'compysAndStegosaurus',
    others: ['triceratops', 'broodMother'],
  },
  { first: bitterBrew, plan: tarPlans, job: 'herd', others: ['compy', 'raptor'] },
];

const upgrades = jobs.flatMap(({ first, plan, ...rest }) => [
  { name: first.name, plan: plan(first.id), branch: first.branch, ...rest },
  {
    name: first.upgrades[0].name,
    plan: plan(first.id, first.upgrades[0].id),
    branch: first.branch,
    ...rest,
  },
]);

const isCrowd = (id: string): id is Crowd => id in crowds;

// Each test plays many waves, which can take a while on a busy computer.
describe.each(upgrades)('for the same money, $name', { timeout: 60_000 }, (upgrade) => {
  const { plan, branch, job, others } = upgrade;

  it('clearly beats basic towers against the dinos it is said to be good against', () => {
    expect(branch.goodAgainst).toContain(crowds[job][0].enemy.id);
    for (const id of new Set([job, ...branch.goodAgainst])) {
      if (!isCrowd(id)) throw new Error(`There is no crowd of ${id}`);
      expect(shareOfBasics(plan, id), id).toBeLessThanOrEqual(CLEARLY_BETTER);
    }
  });

  it('is no better than basic towers against at least two other kinds', () => {
    for (const id of others) expect(shareOfBasics(plan, id), id).toBeGreaterThanOrEqual(1);
  });
});

describe('against the Brood Mother and her brood', { timeout: 120_000 }, () => {
  it.each([0, 1])("no other branch helps more than Witch's brew, with upgrade %i", (step) => {
    const shares = upgrades
      .filter((_, i) => i % 2 === step)
      .map(({ plan, branch }) => ({
        name: branch.name,
        share: shareOfBasics(plan, 'broodMother'),
      }));
    const brew = shares.find(({ name }) => name === bitterBrew.branch.name);
    for (const { name, share } of shares)
      expect(share, name).toBeGreaterThanOrEqual(brew?.share ?? 1);
  });
});
