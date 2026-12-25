import { describe, expect, it } from 'vitest';
import { branchesOf, withOnly } from '../../scripts/balance/branches';
import { valleyLevel } from '../../src/data/levels';
import { formsOf } from '../../src/sim/forms';

const { towers } = valleyLevel;

describe('comparing branches', () => {
  it('covers no upgrades at all and every branch of every tower', () => {
    const names = towers.flatMap(({ upgrades = [] }) => upgrades.map(({ branch }) => branch?.name));
    expect(branchesOf(towers).map(({ name }) => name)).toEqual(['none', ...names]);
  });

  it('offers all towers, but upgrades only along that branch', () => {
    for (const branch of branchesOf(towers)) {
      const level = withOnly(valleyLevel, branch);
      expect(level.towers.map(({ id }) => id)).toEqual(towers.map(({ id }) => id));
      const offered = level.towers.flatMap((tower) => formsOf(tower).slice(1));
      const first = towers.flatMap(formsOf).find(({ id }) => id === branch.first);
      expect(offered).toEqual(first ? formsOf(first) : []);
    }
  });
});
