import { Box3, Mesh, MeshStandardMaterial, type Object3D, Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, enemies } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { DefeatShow } from '../../src/render/defeat';
import { DinoModel } from '../../src/render/dino';
import { dinoLooks } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const FRAME = 1 / 60;

const all = [...enemies.map(({ id }) => id), 'unicorn'].flatMap((id) =>
  dinoLooks(id).flatMap(({ name: look, defeats }) =>
    defeats.map((defeat) => ({ id, look, name: defeat.name, defeat })),
  ),
);

describe.each(all)('$id, $look: $name', ({ id, look, defeat }) => {
  it.each([1, -1])('goes down on the spot and is out of sight in the end, side %i', (side) => {
    const dino = new DinoModel(id, look);
    const { model } = dino;
    model.position.set(3, 0, 2);
    model.rotation.y = 1;
    const box = (part: Object3D = model) => new Box3().setFromObject(part, true);
    const height = box().max.y;
    const show = new DefeatShow(dino, defeat, side);
    let age = 0;
    const play = (until: number) => {
      let going = true;
      while (going && age < until) {
        age += FRAME;
        going = show.update(FRAME);
      }
      return going;
    };

    expect(play(defeat.down)).toBe(true);
    if (!defeat.vanishes) {
      expect(box().max.y).toBeLessThan(height * 0.95);
      expect(box().max.y).toBeGreaterThan(0.1);
      // Only what sticks out of its body, such as a frill, digs in. In the first look nothing grows on it.
      const trunk = model.children[0]?.children[0];
      if (look === dinoLooks(id)[0].name) expect(box(trunk).min.y).toBeGreaterThan(-0.12);
      expect(box().min.y).toBeGreaterThan(-0.45);
    }
    // It turns around its middle, so the spot between its feet moves as far as that is high.
    const tall = dino.look.scale * dino.size.middle;
    const far = Math.max(1.3, tall + 0.01);
    expect(Math.hypot(model.position.x - 3, model.position.z - 2)).toBeLessThan(far);

    expect(play(2)).toBe(false);
    if (defeat.vanishes) expect(model.scale.length()).toBeLessThan(0.05);
    else expect(box().max.y).toBeLessThan(0);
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
  it('lets a dino fall in the step in which the spear that defeats it lands', () => {
    const { world, herd, effects } = start({ ...spearThrower, range: 1.02 });
    const draw = () => {
      stepWorld(world);
      herd.update(world, 1, FRAME);
    };
    while (world.shots.length === 0 && world.status !== 'won') draw();
    const thrownAt = herd.positionOf(1)?.x ?? 0;
    // It walks on while the spear is in the air.
    for (let i = 1; i < (world.shots[0]?.duration ?? 0); i++) draw();
    expect(herd.positionOf(1)?.x).toBeGreaterThan(thrownAt + 0.1);
    expect(effects.model.children).toHaveLength(0);

    draw();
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
    const clean = colors(herd.model);
    enemy.slowPercent = 40;
    herd.update(world, 1, FRAME);
    const tarred = colors(herd.model.children[0]);
    expect(clean).not.toEqual(expect.arrayContaining(tarred));

    enemy.health = 0;
    world.enemies = [];
    herd.update(world, 1, FRAME);
    effects.update(0.3);
    const fallen = effects.model.children.find((child) => colors(child).length > tarred.length);
    // After the dino comes the dust.
    expect(colors(fallen).slice(0, tarred.length)).toEqual(tarred);
  });

  it('lets a dino that escaped walk on instead of falling', () => {
    const { world, herd, effects } = start(null);
    for (let i = 0; i < 600; i++) {
      stepWorld(world);
      herd.update(world, 1, FRAME);
    }
    expect(world.lives).toBe(valleyLevel.startingLives - compy.livesLost);
    expect(herd.positionOf(1)).toBeNull();
    effects.update(1);
    const [escaped] = effects.model.children;
    expect(escaped?.position.x).toBeGreaterThan(5);
    expect(escaped?.rotation.x).toBe(0);
  });

  /** Defeats a swarm one by one, and tells how each one looks a moment later. */
  function defeatSwarm(): string[] {
    const wave = [{ enemy: compy, count: 6, start: 0, interval: 0.1 }];
    const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
    applyCommand(world, { type: 'startWave' });
    const effects = new Effects();
    const village = new Village(valleyLevel.map, effects);
    const herd = new Herd(valleyLevel.map.path, effects, new Quaternion(), village);
    while (world.enemies.length < 6) stepWorld(world);
    return world.enemies.map((enemy) => {
      herd.update(world, 1, FRAME);
      enemy.health = 0;
      world.enemies = world.enemies.filter((other) => other !== enemy);
      herd.update(world, 1, FRAME);
      const show = effects.model.children.at(-1);
      effects.update(0.3);
      const dino = show?.children[0];
      effects.clear();
      return [...(dino?.quaternion ?? []), ...(dino?.scale ?? [])].join();
    });
  }

  it('gives a swarm all kinds of defeats, and the same ones in the same game', () => {
    const looks = defeatSwarm();
    expect(new Set(looks).size).toBeGreaterThanOrEqual(3);
    expect(defeatSwarm()).toEqual(looks);
  });
});
