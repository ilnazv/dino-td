import { Group, Mesh, MeshStandardMaterial, Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, enemies, raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { dinoLook } from '../../src/render/dinos';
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

/** How far a dino's body is tipped back, compared to one that walked as far and was not hit. */
function leanOf(model: Group, id: string, distance: number): number {
  const unharmed = new DinoModel(id);
  unharmed.walk(distance);
  const pitch = ({ children }: Group) => children[0]?.rotation.z ?? 0;
  return pitch(model) - pitch(unharmed.model);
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
  const step = () => {
    stepWorld(world);
    herd.update(world, 1, FRAME);
  };
  /** Steps until a spear is in the air, and returns it. */
  const thrown = () => {
    while (world.shots.length === 0) step();
    return world.shots[0] ?? { duration: 0 };
  };
  /** Steps until just before the spear that was just thrown lands. */
  const fly = () => {
    for (let i = 1; i < thrown().duration; i++) step();
  };
  const look = () => {
    const [body, bar] = herd.model.children;
    if (!(body instanceof Group) || !(bar instanceof Group)) throw new Error('No dino is drawn');
    return {
      brightness: brightness(body),
      lean: leanOf(body, enemy.id, world.enemies[0]?.distance ?? 0),
      bar: bar.visible ? (bar.children[1]?.scale.x ?? 0) : null,
    };
  };
  return { world, herd, effects, step, thrown, fly, look };
}

/** The width of the bar of a dino with this share of its health. */
function barWidth({ id }: EnemyDef, share: number): number | undefined {
  const bar = new HealthBar(dinoLook(id).healthBar, new Quaternion());
  bar.update(0, 0, share);
  return bar.model.children[1]?.scale.x;
}

const once = { ...spearThrower, attack: { ...spearThrower.attack, shotsPerSecond: 0.01 } };

describe('a dino hit by a spear', () => {
  it('flashes, jerks and loses health when the spear lands, not when it is thrown', () => {
    const { world, step, fly, look } = start(raptor, once);
    step();
    fly();
    const before = look();
    expect(world.enemies[0]?.health).toBe(raptor.health);
    expect(before.lean).toBeCloseTo(0);
    expect(before.bar).toBeNull();

    step();
    step();
    const share = 1 - (once.attack.damage - raptor.armor) / raptor.health;
    const hit = look();
    expect(hit.brightness).toBeGreaterThan(before.brightness);
    expect(hit.lean).toBeGreaterThan(0.03);
    expect(hit.bar).toBeCloseTo(barWidth(raptor, share) ?? 0);

    for (let i = 0; i < 20; i++) step();
    expect(look().brightness).toBe(before.brightness);
    expect(look().lean).toBeCloseTo(0);
  });

  it('is not slowed down', () => {
    const { world, herd, step, fly } = start(raptor, once);
    step();
    fly();
    for (let i = 0; i < 10; i++) {
      step();
      expect(herd.positionOf(1)?.x).toBe(world.enemies[0]?.distance);
    }
  });

  it('shows nothing when its armor absorbs all the damage', () => {
    const { step, fly, look } = start({ ...raptor, armor: 99 }, once);
    step();
    const before = look();
    fly();
    for (let i = 0; i < 5; i++) {
      step();
      expect(look()).toEqual(before);
    }
  });

  it('keeps walking with no health bar until the spear that defeats it lands', () => {
    const { herd, step, fly, look } = start({ ...compy, health: 10 }, { ...once, range: 1.02 });
    step();
    fly();
    expect(look().bar).toBeNull();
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
    expect(leanOf(escaped, raptor.id, enemy.distance)).toBeCloseTo(0);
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
    return leanOf(dino.model, def.id, 0);
  };
  expect(lean(0.06)).toBeGreaterThan(lean(0.15));
  expect(lean(0.06)).toBeLessThan(0.2);
  expect(lean(1)).toBeCloseTo(0);
});
