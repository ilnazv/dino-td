import { expect, it } from 'vitest';
import { upgradePlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { highlandLevels } from '../../src/data/highlands';

const seeds = [11, 12, 13, 14, 15];

// Not every plan needs the ledges here. These two do, the others are looked at when the level is balanced.
it.each(['all three, hornets', 'all three, poison frogs'])(
  'Red Steps is won by "%s" on its ledges, and lost by it without them',
  { timeout: 60_000 },
  (name) => {
    const level = highlandLevels.find(({ id }) => id === 'red-steps');
    const plan = upgradePlans.find((one) => one.name === name);
    if (!level || !plan) throw new Error('No such level or plan');
    const winsOf = (offLedges: boolean) =>
      seeds.filter((seed) => play(level, { ...plan, offLedges }, seed).won);
    expect(winsOf(false)).toEqual(seeds);
    expect(winsOf(true)).toEqual([]);
  },
);
