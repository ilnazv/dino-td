import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { valley } from '../../src/data/maps';
import { DinoModel } from '../../src/render/dino';
import { Effects } from '../../src/render/effects';
import { clearHeight, EXIT_WALK, exitOf, playableArea } from '../../src/render/jungleLayout';
import { Raid } from '../../src/render/raid';
import { Village } from '../../src/render/village';
import type { MapDef } from '../../src/sim/types';
import { createWorld } from '../../src/sim/world';

const downwards: MapDef = {
  id: 'downwards',
  width: 9,
  height: 6,
  path: [
    { x: 4, y: 0 },
    { x: 4, y: 5 },
  ],
};

function start(map = valley) {
  const effects = new Effects();
  const village = new Village(map, effects);
  const world = createWorld(valleyLevel, 1);
  /** Lets a dino in after losing lives, without moving it. */
  const lose = (lives: number) => {
    world.lives -= lives;
    village.enter(new DinoModel('raptor'), 2, 20, world);
  };
  const look = () => [...village.model.geometry.getAttribute('position').array].join();
  return { effects, village, world, lose, look };
}

/** Lets every dino in the village run through it. */
function finish(effects: Effects): void {
  for (let i = 0; i < 100; i++) effects.update(0.1);
}

function hiddenCorners(village: Village, map: MapDef): number {
  const corners = village.model.geometry.getAttribute('position');
  expect(corners.count).toBeGreaterThan(0);
  let hidden = 0;
  for (let i = 0; i < corners.count; i++) {
    const limit = clearHeight(playableArea(map), corners.getX(i), corners.getZ(i));
    if (corners.getY(i) > limit) hidden++;
  }
  return hidden;
}

describe('village', () => {
  it.each([valley, downwards])('covers no playable tile of the $id map, whole or ruined', (map) => {
    const { village, effects, lose } = start(map);
    expect(hiddenCorners(village, map)).toBe(0);
    lose(20);
    finish(effects);
    expect(hiddenCorners(village, map)).toBe(0);
  });

  it('breaks something new for every life lost, and is whole again after a reset', () => {
    const { village, effects, lose, look } = start();
    const looks = [look()];
    for (let life = 0; life < valleyLevel.startingLives; life++) {
      lose(1);
      finish(effects);
      looks.push(look());
    }
    expect(new Set(looks).size).toBe(valleyLevel.startingLives + 1);
    village.reset();
    expect(look()).toBe(looks[0]);
  });

  it('breaks things only when the dino reaches them', () => {
    const { effects, lose, look } = start();
    const whole = look();
    lose(1);
    effects.update(1);
    expect(look()).toBe(whole);
    effects.update(1);
    expect(look()).not.toBe(whole);
  });

  it('looks the same however the same lives were lost', () => {
    const [together, apart] = [start(), start()];
    together.lose(5);
    for (const lives of [1, 3, 1]) apart.lose(lives);
    finish(together.effects);
    finish(apart.effects);
    expect(together.look()).toBe(apart.look());
  });
});

describe('a dino that got through', () => {
  it('walks straight on from the end of the path at its own speed, then is gone', () => {
    const raid = new Raid(new DinoModel('raptor'), 2, exitOf(valley), 20);
    expect(raid.model.position.toArray()).toEqual([13, 0, 3]);
    expect(raid.update(1)).toBe(true);
    expect(raid.model.position.toArray()).toEqual([15, 0, 3]);
    expect(raid.update(EXIT_WALK / 2)).toBe(false);
  });
});
