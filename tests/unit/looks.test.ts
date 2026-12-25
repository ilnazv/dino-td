import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { enemies, raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { obstacles } from '../../src/data/obstacles';
import { spearThrower, towers } from '../../src/data/towers';
import { dinoLook, placeholderDino } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { createJungleObstacle } from '../../src/render/themes/jungle/obstacles';
import { Village } from '../../src/render/themes/jungle/village';
import { placeholderTower, towerLook } from '../../src/render/towers';
import { formsOf } from '../../src/sim/forms';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const FRAME = 1 / 60;

describe('every dino, tower and object in the data', () => {
  it.each(enemies)('the $id has a look of its own', ({ id }) => {
    expect(dinoLook(id)).not.toBe(placeholderDino);
  });

  it.each(obstacles)('the $name has a look of its own in the jungle', ({ id }) => {
    expect(createJungleObstacle(id)).not.toBeNull();
  });

  it.each(towers.flatMap(formsOf))('the $name has a look of its own', ({ id }) => {
    expect(towerLook(id)).not.toBe(placeholderTower);
  });
});

describe('a dino without a look', () => {
  /** Draws one as it walks in, and runs until it has left the world. */
  function play(health: number) {
    const enemy = { ...raptor, id: 'unicorn', health };
    const wave = [{ enemy, count: 1, start: 0, interval: 0 }];
    const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
    applyCommand(world, { type: 'startWave' });
    const effects = new Effects();
    const village = new Village(world.level.map, effects);
    const herd = new Herd(world.level.map.path, effects, new Quaternion(), village);
    const run = () => {
      stepWorld(world);
      herd.update(world, 1, FRAME);
      effects.update(FRAME);
      village.update(FRAME, Number.POSITIVE_INFINITY);
    };
    return { world, herd, effects, run };
  }

  it('walks, flinches and is defeated', () => {
    const { world, herd, effects, run } = play(50);
    run();
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('No dino came in');
    enemy.health = 10;
    run();
    enemy.health = 0;
    world.enemies = [];
    run();
    expect(herd.positionOf(1)).toBeNull();
    expect(effects.model.children).toHaveLength(1);
  });

  it('gets through to the village', () => {
    const { world, herd, run } = play(50);
    while (world.status === 'wave') run();
    expect(world.lives).toBeLessThan(valleyLevel.startingLives);
    expect(herd.positionOf(1)).toBeNull();
    for (let i = 0; i < 600; i++) run();
  });
});

describe('a tower without a look', () => {
  it('stands, turns and fires, and its shot lands', () => {
    const look = towerLook('ballista');
    expect(look).toBe(placeholderTower);
    const tower = look.create(spearThrower);
    tower.update(null, FRAME);
    tower.fire(1);
    tower.update(2, FRAME, true);

    const effects = new Effects();
    const to = { x: 2, y: 0 };
    const from = { x: 0, y: 0 };
    look.launch(effects, {
      thrower: 0,
      from,
      to,
      duration: 0.2,
      splashRadius: 0,
      lineLength: 0,
      follow: () => null,
    });
    const [shot] = effects.model.children;
    effects.update(0.1);
    expect(effects.model.children).toEqual([shot]);
    effects.update(0.11);
    // Gone, leaving only the burst where it hit.
    expect(effects.model.children).toHaveLength(1);
    expect(effects.model.children).not.toContain(shot);
    effects.update(1);
    expect(effects.model.children).toHaveLength(0);
  });
});
