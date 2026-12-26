import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult as realCatapult, spearThrower } from '../../src/data/towers';
import { pathTo } from '../../src/sim/forms';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canUpgrade,
  createWorld,
  salePrice,
  stepWorld,
  type World,
} from '../../src/sim/world';

// Prices of its own, so that balancing the game does not change these tests.
const [realBoulder, stoneNet] = realCatapult.upgrades;
const catapult = { ...realCatapult, cost: 100 };
const bigBoulder = { ...realBoulder, cost: 80 };
const last = { ...stoneNet, id: 'last', cost: 40 };
/** A catapult that can be upgraded twice on one of its branches. */
const tower: TowerDef = {
  ...catapult,
  upgrades: [bigBoulder, { ...stoneNet, cost: 70, upgrades: [last] }],
};
const level = { ...valleyLevel, startingMoney: 1000, fullRefundSeconds: 0, towers: [tower] };
const grass = { x: 6, y: 5 };

const upgrade = (world: World, to: string, id = 1) =>
  applyCommand(world, { type: 'upgradeTower', id, to });

function withCatapult(startingMoney = 1000, tile: Vec2 = grass, waves = level.waves): World {
  const world = createWorld({ ...level, approach: 0, startingMoney, waves }, 1);
  applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
  expect(world.towers).toHaveLength(1);
  return world;
}

describe('upgrading a tower', () => {
  it('takes the price and turns it into the upgrade, on the same tile', () => {
    const world = withCatapult();
    upgrade(world, 'bigBoulder');
    expect(world.money).toBe(820);
    expect(world.towers).toMatchObject([{ id: 1, def: bigBoulder, tile: grass }]);
  });

  it('follows one branch, one upgrade after the other', () => {
    const world = withCatapult();
    upgrade(world, 'last');
    expect(world.towers).toMatchObject([{ def: { id: 'catapult' } }]);
    upgrade(world, 'stoneNet');
    upgrade(world, 'bigBoulder');
    upgrade(world, 'stoneNet');
    expect(world).toMatchObject({ money: 830, towers: [{ def: { id: 'stoneNet' } }] });
    upgrade(world, 'last');
    expect(world).toMatchObject({ money: 790, towers: [{ def: { id: 'last' } }] });
  });

  it('needs enough money, and can use the last of it', () => {
    const short = withCatapult(179);
    expect(canUpgrade(short, short.towers[0] as World['towers'][0], 'bigBoulder')).toBe(false);
    upgrade(short, 'bigBoulder');
    expect(short).toMatchObject({ money: 79, towers: [{ def: { id: 'catapult' } }] });

    const exact = withCatapult(180);
    upgrade(exact, 'bigBoulder');
    expect(exact).toMatchObject({ money: 0, towers: [{ def: bigBoulder }] });
  });

  it('is ignored for a tower that does not exist', () => {
    const world = withCatapult();
    upgrade(world, 'bigBoulder', 99);
    expect(world).toMatchObject({ money: 900, towers: [{ def: { id: 'catapult' } }] });
  });

  it('works while paused, but not once the game is over', () => {
    const waves = [[{ enemy: raptor, count: 1, start: 0, interval: 1 }]];
    // Out of range of the path, so the raptor escapes.
    const world = withCatapult(1000, { x: 0, y: 8 }, waves);
    applyCommand(world, { type: 'startWave' });
    applyCommand(world, { type: 'togglePause' });
    upgrade(world, 'stoneNet');
    expect(world.towers).toMatchObject([{ def: { id: 'stoneNet' } }]);
    applyCommand(world, { type: 'togglePause' });
    for (let i = 0; i < 10_000 && world.status === 'wave'; i++) stepWorld(world);
    expect(world.status).toBe('won');
    upgrade(world, 'last');
    expect(world.towers).toMatchObject([{ def: { id: 'stoneNet' } }]);
  });

  it('counts for the refund, rounded down once for everything spent', () => {
    const world = withCatapult();
    upgrade(world, 'stoneNet');
    upgrade(world, 'last');
    // 70% of 100 + 70 + 40.
    expect(salePrice(world.level, world.towers[0] as World['towers'][0])).toBe(147);
    applyCommand(world, { type: 'sellTower', id: 1 });
    expect(world).toMatchObject({ money: 937, towers: [] });
  });
});

describe('the way to an upgrade', () => {
  it('goes from the tower over each upgrade in between', () => {
    const net = tower.upgrades?.[1];
    expect(pathTo([spearThrower, tower], last)).toEqual([tower, net, last]);
    expect(pathTo([spearThrower, tower], tower)).toEqual([tower]);
    expect(pathTo([spearThrower], last)).toEqual([]);
  });
});

describe('an upgrade during a fight', () => {
  /** A catapult next to a dino that hardly moves, which has just fired. */
  function fight(): World {
    const enemy = { ...raptor, armor: 0, speed: 0.01, health: 1000 };
    const waves = [[{ enemy, count: 1, start: 0, interval: 1 }]];
    const world = withCatapult(1000, { x: 0, y: 1 }, waves);
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; world.shots.length === 0; i++) {
      if (i > 100) throw new Error('It never fired');
      stepWorld(world);
    }
    return world;
  }
  const run = (world: World, steps: number) => {
    for (let i = 0; i < steps; i++) stepWorld(world);
  };

  it('leaves the stone in the air alone, gives no free shot, and hits harder from the next one', () => {
    const world = fight();
    upgrade(world, 'bigBoulder');
    run(world, 60);
    expect(world.shots).toHaveLength(0);
    expect(world.enemies[0]?.health).toBe(1000 - catapult.attack.damage);
    run(world, 150);
    expect(world.enemies[0]?.health).toBe(1000 - catapult.attack.damage - bigBoulder.attack.damage);
  });
});
