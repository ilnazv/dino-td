import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower } from '../../src/data/towers';
import type { Vec2 } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld, stepWorld, type World } from '../../src/sim/world';

const grass = { x: 6, y: 4 };

function build(world: World, tile: Vec2): void {
  applyCommand(world, { type: 'buildTower', tower: spearThrower, tile });
}

describe('building a spear thrower', () => {
  it('puts it on a free grass tile and takes 50 money', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    expect(world.money).toBe(100);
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
    expect(canBuild(world, spearThrower, tile)).toBe(false);
    build(world, tile);
    expect(world).toMatchObject({ money: 150, towers: [] });
  });

  it('is refused on another tower', () => {
    const world = createWorld(valleyLevel, 1);
    build(world, grass);
    build(world, { ...grass });
    expect(world.money).toBe(100);
    expect(world.towers).toHaveLength(1);
  });

  it('needs enough money, and can use the last of it', () => {
    const world = createWorld({ ...valleyLevel, startingMoney: 99 }, 1);
    build(world, grass);
    build(world, { x: 7, y: 4 });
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
    build(world, { x: 7, y: 4 });
    expect(world.towers).toHaveLength(2);
  });

  it('is refused once the game is over', () => {
    const waves = [[{ enemy: raptor, count: 1, start: 0, interval: 1 }]];
    const world = createWorld({ ...valleyLevel, waves }, 1);
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 10_000 && world.status === 'wave'; i++) stepWorld(world);
    expect(world.status).toBe('won');
    build(world, grass);
    expect(world.towers).toEqual([]);
  });
});
