import { expect, it } from 'vitest';
import { play } from '../../scripts/balance/play';
import { ashLevels } from '../../src/data/ashlands';
import { bedInWave } from '../../src/sim/eruptions';

const throne = ashLevels.at(-1);
if (throne?.id !== 'throne-of-the-tyrant') throw new Error('Missing Ashlands finale');
const level = throne;

it('cools the only lava bed before the King arrives', () => {
  expect(level.map.lavaBeds).toHaveLength(1);
  expect(bedInWave(level, 0, 6)).toBe('lava');
  expect(bedInWave(level, 0, 8)).toBe('rock');
  expect(ashLevels).toHaveLength(10);
});

it('can be won with big boulders and tar', () => {
  const plan = { name: 'boulders and tar', buy: ['catapult', 'bigBoulder', 'tar'] };
  expect(play(level, plan, 11).won).toBe(true);
});
