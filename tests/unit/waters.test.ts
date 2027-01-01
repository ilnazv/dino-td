import { expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { passLevels } from '../../src/data/pass';
import { riverLevels } from '../../src/data/river';
import { watersOf } from '../../src/sound/waters';

function sound(id: string) {
  const level = [...levels, ...riverLevels, ...passLevels].find((one) => one.id === id);
  if (!level) throw new Error(id);
  return watersOf(level.map);
}

it('hears the near river more clearly than the one along the edge', () => {
  const edge = sound('last-of-the-jungle').water(0);
  const pools = sound('lily-pools').water(0);
  const rapids = sound('the-rapids').water(0);
  expect(edge).toBeGreaterThan(0);
  expect(edge).toBeLessThan(pools / 2);
  expect(rapids).toBeGreaterThan(1.3 * pools);
});

it('tracks the height of the flood in either direction', () => {
  const { water } = sound('high-water');
  expect(water(0.9)).toBeGreaterThan(water(0));
  expect(water(1.8)).toBeGreaterThan(water(0.9));
  expect(water(0.9)).toBeCloseTo((water(0) + water(1.8)) / 2);
});

it('hears frogs at ponds but no rushing water on ice or dry land', () => {
  expect(sound('waterhole').frogs).toBeGreaterThan(sound('valley').frogs);
  expect(sound('waterhole').water(0)).toBe(0);
  expect(sound('lily-pools').frogs).toBe(0);
  const ice = passLevels.find((one) => one.map.river?.ice);
  expect(sound(ice?.id ?? '').water(0)).toBe(0);
});
