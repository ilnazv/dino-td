import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { towerLook } from '../../src/render/towers';
import { BoneBallista } from '../../src/render/towers/boneBallista';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const [harpooner] = spearThrower.upgrades;
const [boneBallista] = harpooner.upgrades;
const { health, armor } = triceratops;

/** A path that comes straight at a tower on (7, 0) and turns away in front of it. */
const map = {
  id: 'corner',
  width: 12,
  height: 9,
  path: [
    { x: 0, y: 0 },
    { x: 6, y: 0 },
    { x: 6, y: 8 },
  ],
};

/** Slow dinos at these distances along the path, and a tower. */
function fight(def: TowerDef, tile: Vec2, distances: readonly number[], dino = triceratops): World {
  const enemy = { ...dino, speed: 0.01 };
  const waves = [[{ enemy, count: distances.length, start: 0, interval: 1 / 60 }]];
  const level = { ...valleyLevel, map, approach: 0, waves, towers: [def], startingMoney: 1000 };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  while (world.enemies.length < distances.length) stepWorld(world);
  world.enemies.forEach((each, i) => {
    each.distance = distances[i] ?? 0;
  });
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });
  return world;
}

/** The health that each dino loses to the first shot. */
function firstShot(world: World): readonly number[] {
  const all = [...world.enemies];
  for (let i = 0; i < 14; i++) stepWorld(world);
  return all.map((dino) => health - dino.health);
}

describe('harpoons', () => {
  it('ignore armor', () => {
    const at = { x: 7, y: 0 };
    expect(armor).toBeGreaterThan(0);
    expect(firstShot(fight(spearThrower, at, [5]))).toEqual([spearThrower.attack.damage - armor]);
    expect(firstShot(fight(harpooner, at, [5]))).toEqual([30]);
  });

  it('are not thrown at a dino that those in the air defeat', () => {
    const world = fight(harpooner, { x: 7, y: 0 }, [5], { ...triceratops, health: 30, armor: 25 });
    applyCommand(world, { type: 'buildTower', tower: harpooner.id, tile: { x: 7, y: 1 } });
    stepWorld(world);
    expect(world.shots).toHaveLength(1);
  });

  it('of a ballista go through up to three dinos in a line', () => {
    const at = { x: 7, y: 0 };
    expect(firstShot(fight(boneBallista, at, [5.8, 5, 4.2, 3.4]))).toEqual([70, 70, 70, 0]);
    // The harpooner's stop at the first.
    expect(firstShot(fight(harpooner, at, [5.8, 5]))).toEqual([30, 0]);
  });

  it('reach others behind the range, but not past the end of the line', () => {
    const { range, attack } = boneBallista;
    const { length } = attack.line;
    expect(length).toBeGreaterThan(range);
    const beyond = [4, 7 - length + 0.1, 7 - length - 0.1];
    expect(firstShot(fight(boneBallista, { x: 7, y: 0 }, beyond))).toEqual([70, 70, 0]);
  });

  it('miss dinos beside the line and behind the tower', () => {
    // The path goes down on x = 6. The target is on (6, 5), the others on (6, 4), (6, 3) and (6, 2).
    const world = fight(boneBallista, { x: 7, y: 4 }, [11, 10, 9, 8]);
    expect(firstShot(world)).toEqual([70, 0, 0, 0]);
  });

  it('always hit the target, even behind three others', () => {
    // Around the corner from (3, 1), all four are in a line. The first one is the target, and furthest away.
    const world = fight(boneBallista, { x: 3, y: 1 }, [6.3, 5.7, 5.5, 5.3]);
    expect(firstShot(world)).toEqual([70, 0, 70, 70]);
  });
});

describe('a flying harpoon', () => {
  it('leaves the ballista where it lay, hits in time, and flies on to the end of its line', () => {
    const ballista = new BoneBallista();
    ballista.fire(0.5);
    ballista.update(null, 0.0849);
    const lay = ballista.muzzle();

    const effects = new Effects();
    const to = { x: 2 * Math.cos(0.5), y: 2 * Math.sin(0.5) };
    const shot = { thrower: 0, from: { x: 0, y: 0 }, to, duration: 0.2, splashRadius: 0 };
    towerLook('boneBallista').launch(effects, { ...shot, lineLength: 4.5, follow: () => null });
    const [harpoon] = effects.model.children;
    expect(harpoon?.position.distanceTo(lay)).toBeLessThan(0.02);
    const count = () => effects.model.children.length;
    effects.update(0.199);
    expect(count()).toBe(2);
    effects.update(0.002);
    expect(harpoon?.position.distanceTo(new Vector3(to.x, 0.42, to.y))).toBeLessThan(0.05);
    // A flash, a ring and splinters.
    expect(count()).toBe(5);

    let furthest = 0;
    for (let i = 0; i < 120; i++) {
      effects.update(1 / 60);
      if (harpoon?.parent) furthest = Math.hypot(harpoon.position.x, harpoon.position.z);
    }
    expect(furthest).toBeGreaterThan(4);
    expect(count()).toBe(0);
  });
});
