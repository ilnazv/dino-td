import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valleyLevel as valley } from '../../src/data/levels';
import { catapult, spearThrower as realSpearThrower, tarSprayer } from '../../src/data/towers';
import type { Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  salePrice,
  stepWorld,
  type World,
} from '../../src/sim/world';

// Prices of its own, so that balancing the game does not change these tests.
const spearThrower = { ...realSpearThrower, cost: 50 };
const valleyLevel = {
  ...valley,
  startingMoney: 250,
  waveRewards: [],
  fullRefundSeconds: 0,
  towers: [spearThrower, catapult, tarSprayer],
};
const grass = { x: 6, y: 5 };

function build(world: World, tile: Vec2): void {
  applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
}

describe('building a spear thrower', () => {
  it('puts it on a free grass tile and takes 50 money', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    expect(world.money).toBe(200);
    expect(world.towers).toMatchObject([{ def: spearThrower, tile: grass }]);
  });

  it.each([
    ['on the path', { x: 2, y: 2 }],
    ['past the left edge', { x: -1, y: 4 }],
    ['past the top edge', { x: 6, y: -1 }],
    ['past the right edge', { x: valleyLevel.map.width, y: 4 }],
    ['past the bottom edge', { x: 6, y: valleyLevel.map.height }],
  ])('is refused %s', (_, tile) => {
    const world = createWorld(valleyLevel, 1);
    expect(canBuild(world, spearThrower.id, tile)).toBe(false);
    build(world, tile);
    expect(world).toMatchObject({ money: 250, towers: [] });
  });

  it('is refused on another tower', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    build(world, { ...grass });
    expect(world.money).toBe(200);
    expect(world.towers).toHaveLength(1);
  });

  it('needs enough money, and can use the last of it', () => {
    const world = createWorld({ ...valleyLevel, startingMoney: 99 }, 1);
    build(world, grass);
    build(world, { x: 7, y: 5 });
    expect(world).toMatchObject({ money: 49 });
    expect(world.towers).toHaveLength(1);

    const exact = createWorld({ ...valleyLevel, startingMoney: 50 }, 1);
    build(exact, grass);
    expect(exact).toMatchObject({ money: 0 });
    expect(exact.towers).toHaveLength(1);
  });

  it('works during a wave and while paused', () => {
    const world = createWorld(valleyLevel, 1);
    applyCommand(world, { type: 'startWave' });
    stepWorld(world);
    build(world, grass);
    applyCommand(world, { type: 'togglePause' });
    build(world, { x: 7, y: 5 });
    expect(world.towers).toHaveLength(2);
  });

  it('is refused once the game is over', () => {
    const waves = [[{ enemy: raptor, count: 1, start: 0, interval: 1 }]];
    const world = createWorld({ ...valleyLevel, approach: 0, waves }, 1);
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 10_000 && world.status === 'wave'; i++) stepWorld(world);
    expect(world.status).toBe('won');
    build(world, grass);
    expect(world.towers).toEqual([]);
  });
});

describe('the towers a level offers', () => {
  const level = { ...valleyLevel, towers: [tarSprayer, spearThrower], startingMoney: 1000 };
  const order = (world: World, tower: string, tile: Vec2) =>
    applyCommand(world, { type: 'buildTower', tower, tile });

  it('can be built', () => {
    const world = createWorld(level, 1);
    order(world, tarSprayer.id, grass);
    order(world, spearThrower.id, { x: 7, y: 5 });
    expect(world.towers).toMatchObject([{ def: tarSprayer }, { def: spearThrower }]);
  });

  it.each([
    ['another tower', catapult.id],
    ['an unknown id', 'cannon'],
  ])('are the only ones: %s is refused even with money for it', (_, id) => {
    const world = createWorld(level, 1);
    expect(canBuild(world, id, grass)).toBe(false);
    order(world, id, grass);
    expect(world).toMatchObject({ money: 1000, towers: [] });
  });

  it('are built with the numbers this level gives them', () => {
    const cheap = { ...spearThrower, cost: 1 };
    const world = createWorld({ ...level, towers: [cheap] }, 1);
    order(world, spearThrower.id, grass);
    expect(world).toMatchObject({ money: 999, towers: [{ def: cheap }] });
  });
});

describe('selling a tower', () => {
  const sell = (world: World, id: number) => applyCommand(world, { type: 'sellTower', id });

  it('pays 70% of the cost, rounded down to whole money', () => {
    const price = (spent: number, level = valleyLevel) =>
      salePrice(level, { spent, fullRefund: 0 });
    expect([50, 75, 100, 1].map((cost) => price(cost))).toEqual([35, 52, 70, 0]);
    // In floating point, 0.57 * 100 is slightly less than 57.
    expect(price(100, { ...valleyLevel, refundPercent: 57 })).toBe(57);
  });

  it('removes only that tower, returns the money and frees the tile', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    build(world, { x: 7, y: 5 });
    sell(world, 1);
    expect(world).toMatchObject({ money: 185, towers: [{ id: 2 }] });
    build(world, grass);
    expect(world).toMatchObject({ money: 135, towers: [{ id: 2 }, { id: 3, tile: grass }] });
  });

  it('is ignored for a tower that never existed or was already sold', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    sell(world, 99);
    expect(world).toMatchObject({ money: 200, towers: [{ id: 1 }] });
    sell(world, 1);
    sell(world, 1);
    expect(world).toMatchObject({ money: 235, towers: [] });
  });

  it('works during a wave and while paused', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    build(world, { x: 7, y: 5 });
    applyCommand(world, { type: 'startWave' });
    stepWorld(world);
    sell(world, 1);
    expect(world).toMatchObject({ money: 185, towers: [{ id: 2 }] });
    applyCommand(world, { type: 'togglePause' });
    sell(world, 2);
    expect(world).toMatchObject({ money: 220, towers: [], paused: true });
  });

  describe('that was just built', () => {
    const level = { ...valleyLevel, fullRefundSeconds: 2 };
    /** A game in its first wave, with a tower that has stood for this many steps of it. */
    const afterSteps = (steps: number) => {
      const world = createWorld(level, 1);
      build(world, grass);
      applyCommand(world, { type: 'startWave' });
      for (let i = 0; i < steps; i++) stepWorld(world);
      return world;
    };

    it('pays back everything for the first seconds, and 70% from then on', () => {
      const early = afterSteps(119);
      sell(early, 1);
      expect(early).toMatchObject({ money: 250, towers: [] });

      const late = afterSteps(120);
      sell(late, 1);
      expect(late).toMatchObject({ money: 235, towers: [] });
    });

    it('does not lose time before a wave or while paused', () => {
      const world = createWorld(level, 1);
      build(world, grass);
      for (let i = 0; i < 200; i++) stepWorld(world);
      applyCommand(world, { type: 'startWave' });
      applyCommand(world, { type: 'togglePause' });
      for (let i = 0; i < 200; i++) stepWorld(world);
      sell(world, 1);
      expect(world).toMatchObject({ money: 250, towers: [] });
    });

    it('does not make an older tower pay back everything', () => {
      const world = afterSteps(120);
      build(world, { x: 7, y: 5 });
      sell(world, 1);
      expect(world).toMatchObject({ money: 185, towers: [{ id: 2 }] });
      sell(world, 2);
      expect(world).toMatchObject({ money: 235, towers: [] });
    });
  });

  it('stops its attacks', () => {
    // Slow enough to stay in range.
    const enemy = { ...raptor, speed: 0.1 };
    const waves = [[{ enemy, count: 1, start: 0, interval: 1 }]];
    const world = createWorld({ ...valleyLevel, approach: 0, waves }, 1);
    build(world, { x: 0, y: 1 });
    applyCommand(world, { type: 'startWave' });
    // Long enough for the first spear to land.
    for (let i = 0; i < 10; i++) stepWorld(world);
    const health = raptor.health - (spearThrower.attack.damage - raptor.armor);
    expect(world.enemies[0]?.health).toBe(health);
    sell(world, 1);
    for (let i = 0; i < 120; i++) stepWorld(world);
    expect(world.enemies[0]?.health).toBe(health);
  });

  it.each([
    ['won', 20],
    ['lost', 1],
  ])('is refused once the game is %s', (status, startingLives) => {
    const waves = [[{ enemy: raptor, count: 1, start: 0, interval: 1 }]];
    const world = createWorld({ ...valleyLevel, approach: 0, waves, startingLives }, 1);
    // Out of range of the path, so the raptor escapes.
    build(world, { x: 0, y: 8 });
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 10_000 && world.status === 'wave'; i++) stepWorld(world);
    expect(world.status).toBe(status);
    sell(world, 1);
    expect(world).toMatchObject({ money: 200, towers: [{ id: 1 }] });
  });
});
