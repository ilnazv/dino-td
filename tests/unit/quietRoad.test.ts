import { expect, it } from 'vitest';
import type { Plan } from '../../scripts/balance/play';
import { play } from '../../scripts/balance/play';
import { leaellynasaura } from '../../src/data/enemies';
import { hollowLevels } from '../../src/data/hollow';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';

const level = hollowLevels.find(({ id }) => id === 'the-quiet-road');
if (!level) throw new Error('The Quiet Road is missing');

it('offers something that sticks, which can be paid for before the first Leaellynasaura comes', () => {
  const isIn = (wave: (typeof level.waves)[number]) =>
    wave.some(({ enemy }) => enemy === leaellynasaura);
  expect(level.waves.findIndex(isIn)).toBe(2);
  expect(level.towers).toContain(tarSprayer);
  // Even together with one of each of the others, before anything is earned.
  expect(level.startingMoney).toBeGreaterThanOrEqual(
    tarSprayer.cost + spearThrower.cost + catapult.cost,
  );
});

it('goes clearly better with something that sticks than without, for the same money', {
  timeout: 120_000,
}, () => {
  // Nobody loses early, so that all games can be compared.
  const endless = { ...level, startingLives: 10_000 };
  const lost = (buy: Plan['buy']) =>
    [1, 2].reduce(
      (sum, seed) => sum + endless.startingLives - play(endless, { name: '', buy }, seed).lives,
      0,
    ) / 2;
  const without = Math.min(lost(['spear', 'catapult']), lost(['spear', 'spear', 'catapult']));
  const mix = lost(['spear', 'catapult', 'tar']);
  expect(without).toBeGreaterThan(level.startingLives);
  expect(mix).toBeLessThan(without / 2);
});
