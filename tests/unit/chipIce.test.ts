import { describe, expect, it } from 'vitest';
import { mixedPlans, upgradePlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { CLICKS_TO_BREAK } from '../../src/data/ice';
import { frozenTrial } from '../../src/data/trials';
import { worlds } from '../../src/data/worlds';
import { stopTower } from '../../src/sim/stopped';
import { applyCommand, createWorld } from '../../src/sim/world';
import { cueOf } from '../../src/sound/cues';

function start(by: 'ice' | 'blow') {
  const world = createWorld(frozenTrial, 1);
  applyCommand(world, { type: 'buildTower', tower: 'spear', tile: { x: 4, y: 4 } });
  const [tower] = world.towers;
  if (!tower) throw new Error('There is no tower');
  stopTower(tower, by, 5);
  return { world, tower, click: () => applyCommand(world, { type: 'chipIce', id: tower.id }) };
}

describe('clicking on a tower', () => {
  it('breaks its ice with the third click, and each one is heard', () => {
    const { tower, click } = start('ice');
    expect(CLICKS_TO_BREAK).toBe(3);
    for (let i = 1; i <= CLICKS_TO_BREAK; i++) {
      expect(tower.stopped?.by).toBe('ice');
      expect(click().map(cueOf)).toEqual(['chipIce']);
    }
    expect(tower.stopped).toBeNull();
    expect(click()).toEqual([]);
  });

  it('does not help against a blow, or while the game is paused', () => {
    const blow = start('blow');
    expect(blow.click()).toEqual([]);
    expect(blow.tower.stopped).not.toBeNull();
    const ice = start('ice');
    ice.world.paused = true;
    expect(ice.click()).toEqual([]);
    expect(ice.tower.stopped?.by).toBe('ice');
    expect(ice.tower.stopped?.clicks).toBeUndefined();
  });

  it('starts over with ice that is new', () => {
    const { tower, click } = start('ice');
    click();
    click();
    stopTower(tower, 'ice', 6);
    click();
    expect(tower.stopped).not.toBeNull();
  });
});

// The simulated players never click on ice.
const icy = worlds
  .flatMap(({ places }) => places.map(({ level }) => level))
  .filter(({ waves }) => waves.flat().some(({ enemy }) => enemy.freezes || enemy.claws));

it.each(icy)('$name can be won without it', { timeout: 180_000 }, (level) => {
  const winner = [...mixedPlans, ...upgradePlans].find((plan) =>
    [1, 2, 3].every((seed) => play(level, plan, seed).won),
  );
  expect(winner).toBeDefined();
});
