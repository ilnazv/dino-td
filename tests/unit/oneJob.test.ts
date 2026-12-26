import { describe, expect, it } from 'vitest';
import { type Crowd, crowds, shareOfBasics, spearPlan } from '../../scripts/balance/oneJob';
import { spearThrower } from '../../src/data/towers';

/** An upgrade clearly beats basic towers if it needs at most this share of their money. */
const CLEARLY_BETTER = 0.8;

const [harpooner, huntingPair, poisonSpears] = spearThrower.upgrades;
/** The dino that each branch is for, and some that basic towers are at least as good against. */
const jobs: readonly {
  readonly first: (typeof spearThrower.upgrades)[number];
  readonly job: Crowd;
  readonly others: readonly Crowd[];
}[] = [
  { first: harpooner, job: 'triceratops', others: ['raptor', 'pachycephalosaurus'] },
  { first: huntingPair, job: 'stegosaurus', others: ['compy', 'triceratops'] },
  { first: poisonSpears, job: 'pachycephalosaurus', others: ['raptor', 'triceratops'] },
];

const upgrades = jobs.flatMap(({ first, ...rest }) => [
  { name: first.name, plan: spearPlan(first.id), branch: first.branch, ...rest },
  {
    name: first.upgrades[0].name,
    plan: spearPlan(first.id, first.upgrades[0].id),
    branch: first.branch,
    ...rest,
  },
]);

const isCrowd = (id: string): id is Crowd => id in crowds;

// Each test plays many waves, which can take a while on a busy computer.
describe.each(upgrades)('for the same money, $name', { timeout: 60_000 }, (upgrade) => {
  const { plan, branch, job, others } = upgrade;

  it('clearly beats basic towers against the dinos it is said to be good against', () => {
    expect(branch.goodAgainst).toContain(job);
    for (const id of branch.goodAgainst) {
      if (!isCrowd(id)) throw new Error(`There is no crowd of ${id}`);
      expect(shareOfBasics(plan, id), id).toBeLessThanOrEqual(CLEARLY_BETTER);
    }
  });

  it('is no better than basic towers against at least two other kinds', () => {
    for (const id of others) expect(shareOfBasics(plan, id), id).toBeGreaterThanOrEqual(1);
  });
});
