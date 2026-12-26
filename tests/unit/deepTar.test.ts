import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { pachycephalosaurus, raptor } from '../../src/data/enemies';
import { tarSprayer } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { towerLook } from '../../src/render/towers';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [tarPool] = tarSprayer.upgrades;
const [tarIdol] = tarPool.upgrades;
const AT = { x: 7, y: 0 };
const STAMP = 48;
/** Steps that it holds a dino. */
const HOLD = toSteps(tarIdol.attack.holds.seconds);

function step(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

/** Moves the first dino to a place on the path. */
function put(world: World, distance: number): void {
  const [enemy] = world.enemies;
  if (enemy) enemy.distance = distance;
}

const slow = (world: World) => world.enemies[0]?.slowPercent;

/** Lets time pass, and returns the steps in which the first dino was held. */
function heldSteps(world: World, steps: number): number[] {
  const held: number[] = [];
  for (let i = 1; i <= steps; i++) {
    stepWorld(world);
    if (slow(world) === 100) held.push(i);
  }
  return held;
}

describe('a tar pool', () => {
  it('sticks to a dino for a second after it has left', () => {
    const world = fight(tarPool, AT, [5]);
    step(world, 1);
    expect(slow(world)).toBe(tarPool.attack.slowPercent);
    put(world, 1);
    step(world, 60);
    expect(slow(world)).toBe(tarPool.attack.slowPercent);
    step(world, 1);
    expect(slow(world)).toBe(0);
  });

  it('lets no dino past its top speed, except one that charges, and slows others as usual', () => {
    const world = fight(tarPool, AT, [5], pachycephalosaurus);
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('There is no dino');
    /** Tiles per second in the next step, from the same place each time. */
    const speedOf = (speed: number, charging = 0) => {
      Object.assign(enemy, { speed, charging, distance: 5, tar: null });
      step(world, 1);
      return (enemy.distance - 5) / STEP_SECONDS;
    };
    const { fastest, slowPercent } = tarPool.attack;
    expect(speedOf(3)).toBeCloseTo(fastest);
    expect(speedOf(3, 10)).toBeCloseTo(3 * (1 + pachycephalosaurus.charge.fasterPercent / 100));
    expect(speedOf(1)).toBeCloseTo(1 - slowPercent / 100);
  });

  it('sticks no longer with the plain tar sprayer', () => {
    const world = fight(tarSprayer, AT, [5.5]);
    step(world, 1);
    expect(slow(world)).toBe(40);
    put(world, 1);
    step(world, 1);
    expect(slow(world)).toBe(0);
  });

  it('that is weaker does not wash off a stronger one', () => {
    const weak: TowerDef = {
      ...tarPool,
      id: 'weak',
      attack: { ...tarPool.attack, slowPercent: 10 },
    };
    const world = fight(tarPool, AT, [5], { ...raptor, health: 1000 });
    step(world, 1);
    const [tower] = world.towers;
    if (tower) tower.def = weak;
    step(world, 60);
    expect(slow(world)).toBe(tarPool.attack.slowPercent);
    step(world, 1);
    expect(slow(world)).toBe(10);
  });
});

describe('a tar idol', () => {
  it('holds all in range for a moment, every four seconds', () => {
    const world = fight(tarIdol, AT, [5, 4.6, 1]);
    const [first, second, third] = world.enemies;
    step(world, STAMP + 1);
    expect(world.enemies.map(({ held }) => held)).toEqual([HOLD, HOLD, 0]);
    const before = first?.distance;
    expect(heldSteps(world, HOLD)).toHaveLength(HOLD);
    expect(first?.distance).toBe(before);
    expect([first, second, third].map((dino) => dino?.held)).toEqual([0, 0, 0]);
    // From the start of one hold to the next are 240 steps.
    expect(heldSteps(world, 240)).toEqual(Array.from({ length: HOLD }, (_, i) => 241 - HOLD + i));
    stepWorld(world);
    const walked = (first?.distance ?? 0) - (first?.previousDistance ?? 0);
    expect(walked).toBeCloseTo(
      (first?.speed ?? 0) * (1 - tarIdol.attack.slowPercent / 100) * STEP_SECONDS,
    );
  });

  it('cannot hold a dino that another one held a short while ago', () => {
    const world = fight(tarIdol, AT, [5]);
    step(world, 100);
    applyCommand(world, { type: 'buildTower', tower: tarIdol.id, tile: { x: 7, y: 1 } });
    // Two idols for eight seconds, and it is still held for no more than two of them.
    expect(heldSteps(world, 480).length).toBeLessThanOrEqual(120);
  });

  it('waits for a dino', () => {
    const world = fight(tarIdol, AT, [1]);
    step(world, 30);
    expect(world.shots).toEqual([]);
    put(world, 5);
    const events = Array.from({ length: 60 }, () => stepWorld(world)).flat();
    // It takes no health, so there is no hit.
    expect(events.map(({ type }) => type)).toEqual(['shotFired', 'shotLanded']);
  });

  it('goes on the same way in a saved game', () => {
    const world = fight(tarIdol, AT, [5, 4.6]);
    step(world, 70);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (const each of [world, loaded]) step(each, 300);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it('is drawn holding on to the feet of dinos for as long as that lasts', () => {
    const world = fight(tarIdol, AT, [5]);
    const { map } = world.level;
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    const hands = () => effects.model.children.filter(({ name }) => name === 'tar hands').length;
    const draw = (steps: number) => {
      for (let i = 0; i < steps; i++) {
        stepWorld(world);
        herd.update(world, 1, STEP_SECONDS);
        effects.update(STEP_SECONDS);
      }
    };
    draw(STAMP);
    expect(hands()).toBe(0);
    draw(10);
    expect(hands()).toBe(1);
    draw(75);
    expect(hands()).toBe(0);
  });

  it('is drawn jumping before its wave arrives', () => {
    const tower = towerLook(tarIdol.id).create(tarIdol);
    const heights = () => {
      let highest = 0;
      tower.model.traverse(({ position }) => {
        highest = Math.max(highest, position.y);
      });
      return highest;
    };
    const standing = heights();
    tower.fire(0);
    tower.update(null, 0.28);
    expect(heights()).toBeGreaterThan(standing + 0.2);
    tower.update(null, 0.2);
    expect(heights()).toBeCloseTo(standing);
  });
});
