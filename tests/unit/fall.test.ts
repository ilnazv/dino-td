import { Box3, Mesh, MeshStandardMaterial, type Object3D, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, enemies } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { Effects } from '../../src/render/effects';
import { Fall } from '../../src/render/fall';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const FRAME = 1 / 60;

describe.each(Object.values(enemies))('a falling $id', ({ id }) => {
  it('ends up on its side on the ground, and is out of sight when it is done', () => {
    const { model } = new DinoModel(id);
    model.position.set(3, 0, 2);
    model.rotation.y = 1;
    const fall = new Fall(model, id, 1);
    const top = () => new Box3().setFromObject(model, true).max.y;
    fall.update(0);
    const height = top();

    fall.update(0.75);
    const up = new Vector3(0, 1, 0).applyQuaternion(model.quaternion);
    expect(Math.abs(up.y)).toBeLessThan(0.15);
    expect(top()).toBeLessThan(height * 0.8);
    expect(top()).toBeGreaterThan(0.05);
    expect(new Box3().setFromObject(model, true).min.y).toBeGreaterThan(-0.15);
    expect(model.position.distanceTo(new Vector3(3, 0, 2))).toBeLessThan(1);

    let frames = 0;
    while (fall.update(FRAME)) frames++;
    expect(frames * FRAME).toBeLessThan(0.75);
    expect(top()).toBeLessThan(0);
  });
});

/** Starts a wave of one weak compy that a tower can defeat at once, and draws it. */
function start(tower: TowerDef | null): { world: World; herd: Herd; effects: Effects } {
  const map = {
    ...valleyLevel.map,
    id: 'straight',
    path: [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ],
  };
  const wave = [{ enemy: { ...compy, health: 10 }, count: 1, start: 0, interval: 0 }];
  const towers = tower ? [tower] : [];
  const world = createWorld({ ...valleyLevel, approach: 0, map, towers, waves: [wave] }, 1);
  if (tower) applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x: 1, y: 1 } });
  applyCommand(world, { type: 'startWave' });
  const effects = new Effects();
  return {
    world,
    herd: new Herd(map.path, effects, new Quaternion(), new Village(map, effects)),
    effects,
  };
}

/** The colors of a model's parts. */
function colors(model: Object3D | undefined): number[] {
  const found: number[] = [];
  model?.traverse((part) => {
    if (part instanceof Mesh && part.material instanceof MeshStandardMaterial) {
      found.push(part.material.color.getHex());
    }
  });
  return found;
}

describe('a herd', () => {
  it('keeps a dino walking until the spear that defeated it lands, and then lets it fall', () => {
    const { world, herd, effects } = start({ ...spearThrower, range: 1.02 });
    const draw = () => {
      herd.update(world, 1, FRAME);
      if (world.shots.some(({ age }) => age === 0)) herd.spearThrown(1, 10);
      herd.settle(world);
    };
    while (world.shots.length === 0 && world.status !== 'won') {
      stepWorld(world);
      draw();
    }
    expect(world.enemies).toEqual([]);
    const thrownAt = herd.positionOf(1);
    expect(thrownAt).not.toBeNull();
    herd.update(world, 1, 0.1);
    herd.settle(world);
    expect(herd.positionOf(1)?.x).toBeGreaterThan((thrownAt?.x ?? 0) + 0.1);
    expect(effects.model.children).toHaveLength(0);

    herd.spearLanded(1, 10);
    herd.settle(world);
    expect(herd.positionOf(1)).toBeNull();
    expect(effects.model.children).toHaveLength(1);
  });

  it('lets a dino hit by a stone fall at once', () => {
    const { world, herd, effects } = start({
      ...catapult,
      attack: { ...catapult.attack, splashRadius: 9 },
    });
    while (world.enemies.length > 0 || world.wave === 0 || world.waveStep === 0) {
      stepWorld(world);
      herd.update(world, 1, FRAME);
      herd.settle(world);
    }
    expect(herd.positionOf(1)).toBeNull();
    expect(effects.model.children).toHaveLength(1);
  });

  it('keeps a dino defeated in tar dark while it falls', () => {
    const { world, herd, effects } = start(null);
    stepWorld(world);
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('No dino came in');
    herd.update(world, 1, FRAME);
    herd.settle(world);
    const clean = colors(herd.model);
    enemy.slowPercent = 40;
    herd.update(world, 1, FRAME);
    herd.settle(world);
    const tarred = colors(herd.model.children[0]);
    expect(clean).not.toEqual(expect.arrayContaining(tarred));

    enemy.health = 0;
    world.enemies = [];
    herd.update(world, 1, FRAME);
    herd.settle(world);
    effects.update(0.3);
    const fallen = effects.model.children.find((child) => colors(child).length === tarred.length);
    expect(colors(fallen)).toEqual(tarred);
  });

  it('lets a dino that escaped walk on instead of falling', () => {
    const { world, herd, effects } = start(null);
    for (let i = 0; i < 600; i++) {
      stepWorld(world);
      herd.update(world, 1, FRAME);
      herd.settle(world);
    }
    expect(world.lives).toBe(valleyLevel.startingLives - compy.livesLost);
    expect(herd.positionOf(1)).toBeNull();
    effects.update(1);
    const [escaped] = effects.model.children;
    expect(escaped?.position.x).toBeGreaterThan(5);
    expect(escaped?.rotation.x).toBe(0);
  });
});
