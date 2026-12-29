import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { burntPinesLevel as level } from '../../src/data/ashlands';
import { coelophysis } from '../../src/data/enemies';
import type { Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

/** Harpooners in the middle of the map, where the big ones fall. */
const middle: readonly Vec2[] = [
  { x: 8, y: 7 },
  { x: 8, y: 5 },
  { x: 10, y: 7 },
  { x: 8, y: 6 },
  { x: 10, y: 8 },
  { x: 10, y: 6 },
];
/** The same three catapults with nets of stones, before the middle or behind it. */
const front: readonly Vec2[] = [
  { x: 3, y: 3 },
  { x: 3, y: 4 },
  { x: 6, y: 3 },
];
const back: readonly Vec2[] = [
  { x: 12, y: 4 },
  { x: 13, y: 5 },
  { x: 15, y: 5 },
];

/** Plays only the last wave, against these towers. */
function lastWave(nets: readonly Vec2[]) {
  const waves = [level.waves.at(-1) ?? []];
  const world = createWorld({ ...level, waves, startingMoney: 99_999, startingLives: 500 }, 5);
  const build = (tower: string, to: string, tile: Vec2) => {
    applyCommand(world, { type: 'buildTower', tower, tile });
    applyCommand(world, { type: 'upgradeTower', id: world.towers.at(-1)?.id ?? 0, to });
  };
  for (const tile of middle) build('spear', 'harpooner', tile);
  for (const tile of nets) build('catapult', 'stoneNet', tile);
  expect(world.towers.map(({ def }) => def.id)).toEqual([
    ...middle.map(() => 'harpooner'),
    ...nets.map(() => 'stoneNet'),
  ]);
  applyCommand(world, { type: 'startWave' });
  let meals = 0;
  while (world.status === 'wave')
    meals += stepWorld(world).filter(({ type }) => type === 'mealStarted').length;
  return { meals, lost: 500 - world.lives };
}

describe('Burnt Pines', () => {
  it('is held better by towers that bring down the packs first than by the same ones further back', () => {
    const [first, later] = [lastWave(front), lastWave(back)];
    expect(first.meals).toBeLessThan(later.meals);
    expect(first.lost).toBeLessThan(later.lost);
  });

  it('brings packs in all waves but the first, and never too many dinos at once', () => {
    const packs = level.waves.map((wave) => wave.some(({ enemy }) => enemy.id === coelophysis.id));
    expect(packs).toEqual(level.waves.map((_, i) => i > 0));
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
