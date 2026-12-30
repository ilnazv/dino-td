import { expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { mixedPlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { ashLevels } from '../../src/data/ashlands';
import { tyrantKing } from '../../src/data/enemies';
import { worlds } from '../../src/data/worlds';
import { bedInWave } from '../../src/sim/eruptions';

const throne = ashLevels.at(-1);
if (throne?.id !== 'throne-of-the-tyrant') throw new Error('Missing Ashlands finale');
const level = throne;

it('sends one Tyrant King in the final wave of the tenth Ashlands level and nowhere else', () => {
  expect(ashLevels).toHaveLength(10);
  const appearances = worlds.flatMap(({ places }) =>
    places.flatMap(({ level }) =>
      level.waves.flatMap((wave, i) =>
        wave
          .filter(({ enemy }) => enemy.id === tyrantKing.id)
          .map(({ count }) => [level.id, i + 1, count]),
      ),
    ),
  );
  expect(appearances).toEqual([[level.id, level.waves.length, 1]]);
});

it('cools the only lava bed before the King arrives', () => {
  expect(level.map.lavaBeds).toHaveLength(1);
  expect(bedInWave(level, 0, 6)).toBe('lava');
  expect(bedInWave(level, 0, 8)).toBe('rock');
  for (const wave of level.waves)
    expect(mostAtOnce(level, wave)).toBeLessThanOrEqual(crowdLimitOf(level.id));
});

it('can be won with catapults and tar', () => {
  const plan = mixedPlans.find(({ name }) => name === 'catapults and some tar');
  if (!plan) throw new Error('Missing tower plan');
  expect(play(level, plan, 11).won).toBe(true);
});
