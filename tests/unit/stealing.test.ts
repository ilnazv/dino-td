import { describe, expect, it } from 'vitest';
import { triceratops, troodon } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import { loadWorld, saveWorld } from '../../src/sim/save';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { money: takes } = troodon.steals;
/** Harmless, so that only stealing changes the money. */
const spears = {
  ...spearThrower,
  attack: { ...spearThrower.attack, damage: 0 },
} as TowerDef;

/** Dinos that walk along the road at their real speed, and one tower at (3, 1). */
function start({ distances = [0], dino = troodon, tower = spears } = {}) {
  const world = fight(tower, { x: 3, y: 1 }, distances, dino);
  for (const enemy of world.enemies) Object.assign(enemy, { speed: dino.speed });
  return world;
}

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is left');
  return enemy;
}

/** Steps until a dino is this far along the road, and returns what happened. */
function walkTo(world: World, distance: number): GameEvent[] {
  const events: GameEvent[] = [];
  while (world.enemies[0] && world.enemies[0].distance < distance) events.push(...stepWorld(world));
  return events;
}

const thefts = (events: readonly GameEvent[]) =>
  events.filter(({ type }) => type === 'moneyStolen').length;

describe('a Troodon', () => {
  it('takes money at a tower that it comes past, and only once', () => {
    const world = start();
    const before = world.money;
    expect(thefts(walkTo(world, 1.5))).toBe(0);
    expect(world.money).toBe(before);
    expect(thefts(walkTo(world, 6))).toBe(1);
    expect(world.money).toBe(before - takes);
    expect(first(world).loot).toBe(takes);
    first(world).distance = 2;
    expect(thefts(walkTo(world, 6))).toBe(0);
  });

  it('takes money at every tower', () => {
    const world = start();
    applyCommand(world, { type: 'buildTower', tower: spears.id, tile: { x: 5, y: 1 } });
    const before = world.money;
    walkTo(world, 8);
    expect(world.money).toBe(before - 2 * takes);
  });

  it('leaves towers alone that are not next to its way', () => {
    const world = fight(spears, { x: 3, y: 2 }, [0], troodon);
    Object.assign(first(world), { speed: troodon.speed });
    expect(thefts(walkTo(world, 5))).toBe(0);
  });

  it('never takes more than there is', () => {
    const world = start();
    world.money = 1;
    expect(thefts(walkTo(world, 5))).toBe(1);
    expect(world.money).toBe(0);
    expect(first(world).loot).toBe(1);
  });

  it('gives back all of it when it is defeated', () => {
    const world = start({ tower: { ...spears, attack: spearThrower.attack } });
    const enemy = first(world);
    const before = world.money;
    walkTo(world, 3);
    expect(enemy.loot).toBe(takes);
    enemy.health = 1;
    const events: GameEvent[] = [];
    while (world.enemies.length > 0) events.push(...stepWorld(world));
    expect(events).toContainEqual({
      type: 'lootDropped',
      enemy: { id: enemy.id, def: enemy.def },
      money: takes,
    });
    expect(world.money).toBe(before + troodon.reward);
  });

  it('keeps it when it gets through', () => {
    const world = start();
    const before = world.money;
    const events: GameEvent[] = [];
    while (world.enemies.length > 0) events.push(...stepWorld(world));
    expect(events.some(({ type }) => type === 'dinoEscaped')).toBe(true);
    expect(events.some(({ type }) => type === 'lootDropped')).toBe(false);
    expect(world.money).toBe(before - takes);
  });

  it('is saved with what it carries', () => {
    const world = start();
    walkTo(world, 3);
    const copy = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(copy).toEqual(world);
    expect(thefts(walkTo(copy, 6))).toBe(0);
  });
});

it('no other dino steals', () => {
  const world = start({ dino: triceratops as typeof troodon });
  const before = world.money;
  expect(thefts(walkTo(world, 6))).toBe(0);
  expect(world.money).toBe(before);
});
