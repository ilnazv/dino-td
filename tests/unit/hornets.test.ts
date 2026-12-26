import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { raptor, triceratops } from '../../src/data/enemies';
import { catapult } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Swarms } from '../../src/render/swarms';
import { towerLook } from '../../src/render/towers';
import { RELEASE_SECONDS } from '../../src/render/towers/catapult';
import { loadWorld, saveWorld } from '../../src/sim/save';
import type { EnemyDef } from '../../src/sim/types';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const hornetNest = catapult.upgrades[2];
const [queensPalm] = hornetNest.upgrades;
const AT = { x: 7, y: 0 };
const { damage, swarm } = hornetNest.attack;
const tough: EnemyDef = { ...raptor, health: 1000, armor: 0 };

function step(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

/** Lets each tower throw one nest, and sells them all. */
function throwNests(world: World): void {
  const count = world.towers.length;
  for (let i = 0; world.swarms.length < count; i++) {
    if (i > 200) throw new Error('The nests never broke open');
    stepWorld(world);
  }
  for (const { id } of world.towers) applyCommand(world, { type: 'sellTower', id });
}

const lost = (world: World) => world.enemies.map(({ def, health }) => def.health - health);

describe('hornets', () => {
  it('stay where the nest broke, and sting all near for a while', () => {
    const world = fight(hornetNest, AT, [5, 4, 3], tough);
    throwNests(world);
    expect(lost(world)).toEqual([damage, damage, 0]);
    const at = world.swarms[0]?.at;
    step(world, 60);
    expect(lost(world)[0]).toBeCloseTo(damage + swarm.harmPerSecond);
    expect(world.swarms).toMatchObject([{ at }]);
    step(world, 200);
    expect(world.swarms).toEqual([]);
    const [first, second, third] = lost(world);
    const all = damage + swarm.seconds * swarm.harmPerSecond;
    expect([first, second]).toEqual([expect.closeTo(all), expect.closeTo(all)]);
    expect(third).toBe(0);
  });

  it('lose the armor of a dino from every sting', () => {
    const world = fight(hornetNest, AT, [5]);
    throwNests(world);
    step(world, 60);
    // Armor of 8 leaves 2 of each sting of 10.
    const hit = Math.max(0, damage - triceratops.armor);
    expect(lost(world)[0]).toBeCloseTo(hit + swarm.harmPerSecond * 0.2);
  });

  it('do not add up', () => {
    const world = fight(hornetNest, AT, [5], tough);
    applyCommand(world, { type: 'buildTower', tower: hornetNest.id, tile: { x: 7, y: 1 } });
    throwNests(world);
    expect(world.swarms).toHaveLength(2);
    step(world, 60);
    expect(lost(world)[0]).toBeCloseTo(2 * damage + swarm.harmPerSecond);
  });

  it('of a queen fly after the nearest dino', () => {
    const world = fight(queensPalm, AT, [5, 1], { ...tough, health: 100 });
    throwNests(world);
    const start = world.swarms[0]?.at.x ?? 0;
    step(world, 30);
    // The first one is still alive, and nearest.
    expect(world.swarms[0]?.at.x).toBeCloseTo(start, 1);
    expect(world.enemies).toHaveLength(2);
    const [first] = world.enemies;
    if (first) first.health = 0;
    step(world, 30);
    expect(world.swarms[0]?.at.x).toBeCloseTo(start - 1.3, 1);
    step(world, 120);
    expect(lost(world)[0]).toBeGreaterThan(40);
  });

  it('pay for the dinos they defeat, and leave when the wave is over', () => {
    const world = fight(hornetNest, AT, [5], { ...raptor, health: damage + 10 });
    throwNests(world);
    const { money } = world;
    const { id } = world.swarms[0]?.tower ?? {};
    const events = Array.from({ length: 40 }, () => stepWorld(world)).flat();
    expect(events).toMatchObject([
      { type: 'dinoDefeated', tower: { id }, reward: raptor.reward },
      { type: 'waveEnded' },
    ]);
    expect(world.money).toBe(money + raptor.reward);
    expect(world.swarms).toEqual([]);
  });

  it('go on the same way in a saved game', () => {
    const world = fight(queensPalm, AT, [5, 3], tough);
    while (world.swarms.length === 0) stepWorld(world);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (const each of [world, loaded]) step(each, 150);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
    expect(world.swarms.length).toBeGreaterThan(0);
  });

  it('are drawn where they are, and fly off once they are gone', () => {
    const world = fight(queensPalm, AT, [5], triceratops);
    throwNests(world);
    const swarms = new Swarms();
    swarms.update(world, 1 / 60);
    const [shown] = swarms.model.children;
    expect(shown?.position).toMatchObject(new Vector3(world.swarms[0]?.at.x, 0, 0));
    swarms.update({ swarms: [] }, 0.3);
    expect(swarms.model.children).toEqual([shown]);
    swarms.update({ swarms: [] }, 0.3);
    expect(swarms.model.children).toEqual([]);
  });
});

describe('the palm', () => {
  it('throws its nest from where it held it', () => {
    const tower = towerLook(queensPalm.id).create(queensPalm);
    tower.fire(1);
    tower.update(null, RELEASE_SECONDS - 1e-6);
    tower.model.updateMatrixWorld(true);
    const held = tower.model.getObjectByName('nest')?.getWorldPosition(new Vector3());

    const effects = new Effects();
    towerLook(queensPalm.id).launch(effects, {
      thrower: 0,
      from: { x: 0, y: 0 },
      to: { x: 3 * Math.cos(1), y: 3 * Math.sin(1) },
      duration: 0.5,
      splashRadius: 1,
      lineLength: 0,
      follow: () => null,
    });
    const start = effects.model.children[0]?.position ?? new Vector3();
    expect(held?.distanceTo(start)).toBeLessThan(0.02);
  });
});
