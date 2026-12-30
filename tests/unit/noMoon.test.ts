import { expect, it } from 'vitest';
import {
  ankylosaurus,
  dimetrodon,
  kentrosaurus,
  leaellynasaura,
  pachyrhinosaurus,
  troodon,
} from '../../src/data/enemies';
import { hollowLevels } from '../../src/data/hollow';

const level = hollowLevels.find(({ id }) => id === 'no-moon');
if (!level) throw new Error('No Moon is missing');

it('brings all dinos of the Hollow', () => {
  const all = [
    ...[ankylosaurus, dimetrodon, kentrosaurus],
    ...[leaellynasaura, pachyrhinosaurus, troodon],
  ];
  expect(new Set(level.waves.flat().map(({ enemy }) => enemy))).toEqual(new Set(all));
});

it('has no light but two campfires, and few Ankylosaurus that carry one', () => {
  expect(level.map.dark?.lights.map(({ kind }) => kind)).toEqual(['campfire', 'campfire']);
  for (const wave of level.waves) {
    const lights = wave.filter(({ enemy }) => enemy === ankylosaurus);
    expect(lights.reduce((sum, { count }) => sum + count, 0)).toBeLessThanOrEqual(2);
  }
});
