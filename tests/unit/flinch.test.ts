import { Group, Mesh, MeshStandardMaterial, Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, enemies, raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { Effects } from '../../src/render/effects';
import { HealthBar } from '../../src/render/healthBar';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const FRAME = 1 / 60;

/** The average brightness of a model's own materials. */
function brightness(model: Group): number {
  let sum = 0;
  let count = 0;
  model.traverse((part) => {
    if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) return;
    const { color, emissive, emissiveIntensity } = part.material;
    sum += color.r + color.g + color.b;
    sum += (emissive.r + emissive.g + emissive.b) * emissiveIntensity;
    count++;
  });
  return sum / count;
}

/** Draws one dino walking past a tower that shoots once, and tells what it looks like. */
function start(enemy: EnemyDef, tower: TowerDef) {
  const map = {
    ...valleyLevel.map,
    id: 'straight',
    path: [
      { x: 0, y: 0 },
      { x: 9, y: 0 },
    ],
  };
  const wave = [{ enemy, count: 1, start: 0, interval: 0 }];
  const world = createWorld(
    { ...valleyLevel, approach: 0, map, towers: [tower], waves: [wave] },
    1,
  );
  applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x: 1, y: 1 } });
  applyCommand(world, { type: 'startWave' });
  const effects = new Effects();
  const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
  let seen = 0;
  const step = () => {
    stepWorld(world);
    herd.update(world, 1, FRAME);
    for (const { id, targetId, harm, splash } of world.shots) {
      if (id <= seen) continue;
      seen = id;
      if (!splash) herd.spearThrown(targetId, harm);
    }
    herd.settle(world);
  };
  const look = () => {
    const [body, bar] = herd.model.children;
    if (!(body instanceof Group) || !(bar instanceof Group)) throw new Error('No dino is drawn');
    const trunk = body.children[0];
    return {
      brightness: brightness(body),
      lean: trunk?.rotation.z ?? 0,
      bar: bar.visible ? (bar.children[1]?.scale.x ?? 0) : null,
    };
  };
  return { world, herd, effects, step, look };
}

/** The width of the bar of a dino with this share of its health. */
function barWidth({ id }: EnemyDef, share: number): number | undefined {
  const bar = new HealthBar(id, new Quaternion());
  bar.update(0, 0, share);
  return bar.model.children[1]?.scale.x;
}

const once = { ...spearThrower, attack: { ...spearThrower.attack, shotsPerSecond: 0.01 } };

describe('a dino hit by a spear', () => {
  it('flashes, jerks and loses health when the spear lands, not when it is thrown', () => {
    const { world, herd, step, look } = start(raptor, once);
    step();
    while (world.shots.length === 0) step();
    const { harm } = world.shots[0] ?? { harm: 0 };
    expect(world.enemies[0]?.health).toBe(raptor.health - harm);
    const before = look();
    expect(before.lean).toBeCloseTo(0);
    expect(before.bar).toBeNull();

    herd.spearLanded(1, harm);
    step();
    step();
    const hit = look();
    expect(hit.brightness).toBeGreaterThan(before.brightness);
    expect(hit.lean).toBeGreaterThan(0.03);
    expect(hit.bar).toBeCloseTo(barWidth(raptor, 1 - harm / raptor.health) ?? 0);

    for (let i = 0; i < 20; i++) step();
    expect(look().brightness).toBe(before.brightness);
    expect(look().lean).toBeCloseTo(0);
  });

  it('is not slowed down', () => {
    const { world, herd, step } = start(raptor, once);
    step();
    while (world.shots.length === 0) step();
    herd.spearLanded(1, world.shots[0]?.harm ?? 0);
    for (let i = 0; i < 10; i++) {
      step();
      expect(herd.positionOf(1)?.x).toBe(world.enemies[0]?.distance);
    }
  });

  it('shows nothing when its armor absorbs all the damage', () => {
    const { world, herd, step, look } = start({ ...raptor, armor: 99 }, once);
    step();
    const before = look();
    while (world.shots.length === 0) step();
    expect(world.shots).toMatchObject([{ harm: 0 }]);
    herd.spearLanded(1, 0);
    for (let i = 0; i < 5; i++) {
      step();
      expect(look()).toEqual(before);
    }
  });

  it('keeps showing its health until the spear that defeats it lands', () => {
    const { world, herd, step, look } = start({ ...compy, health: 10 }, { ...once, range: 1.02 });
    step();
    while (world.shots.length === 0) step();
    expect(world.enemies).toEqual([]);
    expect(look().bar).toBeNull();
    herd.spearLanded(1, 10);
    step();
    expect(herd.positionOf(1)).toBeNull();
  });
});

describe('a dino that escapes', () => {
  it('stops flinching from its last hit', () => {
    const { world, effects, step, look } = start(raptor, once);
    step();
    const before = look();
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('No dino came in');
    enemy.health--;
    step();
    step();
    expect(look().brightness).toBeGreaterThan(before.brightness);
    world.enemies = [];
    step();
    const [escaped] = effects.model.children;
    if (!(escaped instanceof Group)) throw new Error('It did not walk on');
    expect(brightness(escaped)).toBe(before.brightness);
    expect(escaped.children[0]?.rotation.z).toBeCloseTo(0);
  });
});

describe('a dino hit by a stone', () => {
  it('flinches in the step in which the stone lands', () => {
    const { world, step, look } = start(raptor, {
      ...catapult,
      attack: { ...catapult.attack, splashRadius: 9 },
    });
    step();
    const before = look();
    while (world.enemies[0]?.health === raptor.health) {
      expect(look()).toEqual(before);
      step();
    }
    expect(look().brightness).toBeGreaterThan(before.brightness);
    expect(look().bar).toBeLessThan(barWidth(raptor, 1) ?? 0);
  });
});

it.each(Object.values(enemies))('a $id flinches the most early on, and then recovers', (def) => {
  const dino = new DinoModel(def.id);
  const lean = (sinceHit: number) => {
    dino.flinch(sinceHit);
    return dino.model.children[0]?.rotation.z ?? 0;
  };
  expect(lean(0.06)).toBeGreaterThan(lean(0.15));
  expect(lean(0.06)).toBeLessThan(0.2);
  expect(lean(1)).toBeCloseTo(0);
});
