import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { ankylosaurus, pteranodon, sinosauropteryx } from '../../src/data/enemies';
import { passLevels, snowyPteranodon } from '../../src/data/pass';
import { spearThrower } from '../../src/data/towers';
import { iceAt } from '../../src/sim/ice';
import { pathLength, pointAt } from '../../src/sim/path';
import { shortcutOf } from '../../src/sim/shortcut';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'blue-cave');
if (!level) throw new Error('Blue Cave is missing');
const cave = level;
const { map } = cave;
const line = shortcutOf(map, { flies: true });
const { leaves = 0, returns = 0 } = line ?? {};

/** Where along the road the ice is, a value for every tenth of a tile. */
const icy = Array.from(
  { length: pathLength(map.path) * 10 },
  (_, i) => iceAt(map, pointAt(map.path, i / 10)) !== null,
);

/** Sends three of them at once, and returns what comes of it. */
function sendFlock(towers: readonly { x: number; y: number }[] = []) {
  const waves = [[{ enemy: snowyPteranodon, count: 3, start: 0, interval: 0.3 }]];
  const world = createWorld({ ...cave, waves, startingMoney: 5000 }, 1);
  for (const tile of towers)
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
  applyCommand(world, { type: 'startWave' });
  let drops = 0;
  const landed: number[] = [];
  while (world.status === 'wave') {
    drops += stepWorld(world).filter(({ type }) => type === 'loadDropped').length;
    for (const { def, distance } of world.enemies)
      if (def.id === sinosauropteryx.id) landed.push(distance);
  }
  return { drops, first: Math.min(...landed), lost: cave.startingLives - world.lives };
}

describe('Blue Cave', () => {
  it('has two stretches of ice on its road, and one of them is a bend', () => {
    const starts = icy.filter((is, i) => is && !icy[i - 1]).length;
    expect(starts).toBe(2);
    expect(iceAt(map, map.path[1] ?? { x: 0, y: 0 })).not.toBeNull();
  });

  it('lets Pteranodons fly over all of the ice', () => {
    expect(icy.indexOf(true) / 10).toBeGreaterThan(leaves);
    expect(icy.lastIndexOf(true) / 10).toBeLessThan(returns);
    // There is enough road left to stop what they drop.
    expect(pathLength(map.path) - returns).toBeGreaterThan(8);
  });

  it('brings a Pteranodon with the numbers of the highlands', () => {
    const { description, carries, ...numbers } = snowyPteranodon;
    expect(pteranodon).toMatchObject(numbers);
    expect(carries.enemy).toBe(sinosauropteryx);
    expect(carries.fallSeconds).toBe(pteranodon.carries.fallSeconds);
    expect(description).toContain(sinosauropteryx.name);
  });

  it('gets a Sinosauropteryx from each of them behind the ice', () => {
    const { drops, first, lost } = sendFlock();
    expect(drops).toBe(3);
    expect(first).toBeGreaterThanOrEqual(returns);
    expect(lost).toBe(3 * (pteranodon.livesLost + sinosauropteryx.livesLost));
  });

  it('gets none from those that are defeated on their way', () => {
    const under = [4, 6, 7, 8, 10].flatMap((x) => [
      { x, y: 7 },
      { x, y: 6 },
    ]);
    expect(sendFlock(under)).toMatchObject({ drops: 0, lost: 0 });
  });

  it('never has more than two Ankylosaurus or too many dinos at once', () => {
    for (const wave of cave.waves) {
      expect(mostAtOnce(cave, wave)).toBeLessThanOrEqual(crowdLimitOf(cave.id));
      const clubs = wave.filter(({ enemy }) => enemy.id === ankylosaurus.id);
      expect(mostAtOnce(cave, clubs)).toBeLessThanOrEqual(2);
    }
  });
});
