import { describe, expect, it } from 'vitest';
import { kentrosaurus, stegosaurus, triceratops } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { radius, damage, stopsSeconds } = kentrosaurus.bursts;
/** One spear defeats whoever has one health left. */
const spears: TowerDef = {
  ...spearThrower,
  range: 4,
  attack: { ...spearThrower.attack, damage: 50, ignoresArmor: true },
};

/** Dinos that hardly move at these distances. The first is about to fall. */
function start(
  kinds: readonly (readonly [EnemyDef, number])[],
  tile = { x: 3, y: 1 },
  tower = spears,
): World {
  const world = fight(
    tower,
    tile,
    kinds.map(([, at]) => at),
    kentrosaurus,
  );
  world.enemies.forEach((enemy, i) => {
    const def = kinds[i]?.[0] ?? kentrosaurus;
    Object.assign(enemy, { def, speed: 0.001, health: i === 0 ? 1 : def.health });
  });
  return world;
}

/** Plays until the first of them has burst, and returns what happened in that step. */
function untilBurst(world: World): readonly GameEvent[] {
  for (let i = 0; i < toSteps(10); i++) {
    const events = stepWorld(world);
    if (events.some(({ type }) => type === 'dinoBurst')) return events;
  }
  return [];
}

const burstsIn = (events: readonly GameEvent[]) =>
  events.filter(({ type }) => type === 'dinoBurst').length;

describe('a Kentrosaurus', () => {
  it('stops a tower close to it for a while', () => {
    const world = start([
      [kentrosaurus, 3],
      [triceratops, 5.5],
    ]);
    expect(burstsIn(untilBurst(world))).toBe(1);
    const [tower] = world.towers;
    expect(tower?.stopped).toEqual({ by: 'blow', stepsLeft: toSteps(stopsSeconds) });
    for (let i = 0; i < toSteps(stopsSeconds); i++) stepWorld(world);
    expect(tower?.stopped).toBeNull();
  });

  it('leaves a tower alone that is two tiles from the road', () => {
    const world = start([[kentrosaurus, 3]], { x: 3, y: 2 });
    expect(burstsIn(untilBurst(world))).toBe(1);
    expect(world.towers[0]?.stopped).toBeNull();
  });

  it('hurts dinos close to it whatever their armor and plates, and nobody else', () => {
    const world = start([
      [kentrosaurus, 3],
      [triceratops, 3 - radius + 0.1],
      [stegosaurus, 3 - radius + 0.2],
      [triceratops, 3 - radius - 0.1],
    ]);
    const others = world.enemies.slice(1);
    untilBurst(world);
    const lost = others.map(({ def, health }) => def.health - health);
    expect(lost).toEqual([damage, damage, 0]);
  });

  it('sets off another one that it defeats, and pays for each once', () => {
    const world = start([
      [kentrosaurus, 4],
      [kentrosaurus, 3],
      [kentrosaurus, 2],
    ]);
    for (const enemy of world.enemies.slice(1)) enemy.health = damage;
    const money = world.money;
    expect(burstsIn(untilBurst(world))).toBe(3);
    expect(world.enemies).toHaveLength(0);
    expect(world.money - money).toBeGreaterThanOrEqual(3 * kentrosaurus.reward);
  });

  it('does not burst when it reaches the village', () => {
    const world = start([[kentrosaurus, 3]], { x: 3, y: 1 }, { ...spears, range: 0.1 });
    const { lives } = world;
    for (const enemy of world.enemies) Object.assign(enemy, { def: { ...kentrosaurus, speed: 9 } });
    const events: GameEvent[] = [];
    for (let i = 0; i < toSteps(20); i++) events.push(...stepWorld(world));
    expect(world.lives).toBe(lives - kentrosaurus.livesLost);
    expect(burstsIn(events)).toBe(0);
  });
});
