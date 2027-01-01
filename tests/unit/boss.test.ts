import { describe, expect, it } from 'vitest';
import { broodMother, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, tarSprayer } from '../../src/data/towers';
import { dinoLook } from '../../src/render/dinos';
import type { GameEvent } from '../../src/sim/events';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';
import { birdsAreQuiet } from '../../src/sound/ambience';
import { cueOf } from '../../src/sound/cues';
import { Footsteps, STRIDE } from '../../src/sound/footsteps';
import { fight } from './helpers/fight';

/** One that lays no eggs, so that nobody else comes. */
const barren: EnemyDef = { ...broodMother, lays: undefined };
const AT = { x: 7, y: 0 };
const [
  {
    upgrades: [quakeTrebuchet],
  },
] = catapult.upgrades;
const [
  {
    upgrades: [tarIdol],
  },
] = tarSprayer.upgrades;

/** Fights one dino for some seconds, and tells what it went through. */
function endure(tower: TowerDef, dino: EnemyDef) {
  const world = fight(tower, AT, [5], dino);
  let [slowest, back, harmed] = [0, 0, false];
  for (let i = 0; i < 600; i++) {
    const before = world.enemies[0]?.distance ?? 0;
    stepWorld(world);
    const [enemy] = world.enemies;
    if (!enemy) break;
    slowest = Math.max(slowest, enemy.slowPercent);
    back = Math.max(back, before - enemy.distance);
    harmed ||= enemy.health < dino.health;
  }
  return { slowest, back, harmed };
}

/** One dino that walks along the whole path of the first level. */
function walk(enemy: EnemyDef) {
  const wave = [{ enemy, count: 1, start: 0, interval: 0 }];
  const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
  applyCommand(world, { type: 'startWave' });
  return world;
}

describe('a boss', () => {
  it('silences the birds only while on the map', () => {
    const world = walk(barren);
    expect(birdsAreQuiet(world)).toBe(false);
    let hushed = false;
    while (world.status === 'wave') {
      for (const event of stepWorld(world)) {
        if (event.type === 'bossArrived') hushed = true;
        if (event.type === 'dinoEscaped') hushed = false;
      }
      if (birdsAreQuiet(world) !== hushed) throw new Error('Birds out of sync with boss');
    }
    expect(birdsAreQuiet(world)).toBe(false);
  });
  it('is slowed half as much by tar', () => {
    const { slowPercent } = tarSprayer.attack;
    expect(endure(tarSprayer, triceratops).slowest).toBe(slowPercent);
    expect(endure(tarSprayer, broodMother).slowest).toBe(slowPercent / 2);
  });

  it('is not held by a tar idol', () => {
    expect(endure(tarIdol, triceratops).slowest).toBe(100);
    expect(endure(tarIdol, broodMother).slowest).toBe(tarIdol.attack.slowPercent / 2);
  });

  it('is harmed by a quake, but not thrown back', () => {
    expect(endure(quakeTrebuchet, triceratops).back).toBeGreaterThan(0);
    expect(endure(quakeTrebuchet, broodMother)).toMatchObject({ back: 0, harmed: true });
  });

  it('is announced once, when it comes onto the map, and costs its lives at the end', () => {
    const world = walk(barren);
    const events: GameEvent[] = [];
    while (world.status === 'wave') {
      for (const event of stepWorld(world)) {
        if (event.type === 'bossArrived') {
          expect(world.enemies[0]?.distance).toBeCloseTo(-0.5, 1);
          expect(cueOf(event)).toBe('broodMotherArrives');
        }
        events.push(event);
      }
    }
    expect(events.map(({ type }) => type)).toEqual(['bossArrived', 'dinoEscaped', 'waveEnded']);
    expect(world.lives).toBe(valleyLevel.startingLives - broodMother.livesLost);
    expect(world.status).toBe('won');
  });
});

describe('the steps of a boss', () => {
  it('are heard whenever one of its feet lands', () => {
    const { scale, walk: gait } = dinoLook(broodMother.id);
    // Two feet land in every cycle, evenly spread.
    expect(STRIDE).toBeCloseTo((gait.reach * scale) / gait.planted, 3);
    const world = walk(barren);
    const footsteps = new Footsteps();
    let heard = 0;
    while (world.status === 'wave') {
      stepWorld(world);
      if (footsteps.heard(world)) heard++;
      // Looking again at the same moment, as in a pause, changes nothing.
      expect(footsteps.heard(world)).toBe(false);
    }
    expect(heard).toBe(Math.floor(world.pathLength / STRIDE) + 1);
  });

  it('are the only ones that are heard', () => {
    const world = walk(triceratops);
    const footsteps = new Footsteps();
    while (world.status === 'wave') {
      stepWorld(world);
      expect(footsteps.heard(world)).toBe(false);
    }
  });
});
