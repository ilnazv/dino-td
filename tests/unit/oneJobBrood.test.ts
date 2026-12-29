import { describe, expect, it } from 'vitest';
import { shareOfBasics } from '../../scripts/balance/oneJob';
import { tarSprayer } from '../../src/data/towers';
import { upgrades } from './helpers/oneJob';

const bitterBrew = tarSprayer.upgrades[2];

describe('against the Brood Mother and her brood', { timeout: 360_000 }, () => {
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
