import { BufferAttribute, type BufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { valley } from '../../src/data/maps';
import { DinoModel } from '../../src/render/dino';
import { dinoLook } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import {
  clearHeight,
  EXIT_WALK,
  exitOf,
  playableArea,
} from '../../src/render/themes/jungle/jungleLayout';
import { Raid } from '../../src/render/themes/jungle/raid';
import { Village } from '../../src/render/themes/jungle/village';
import { breakables, favorites, wall } from '../../src/render/themes/jungle/villageParts';
import type { EnemyDef, MapDef } from '../../src/sim/types';
import { createWorld, type Enemy } from '../../src/sim/world';

const downwards: MapDef = {
  id: 'downwards',
  width: 9,
  height: 6,
  path: [
    { x: 4, y: 0 },
    { x: 4, y: 5 },
  ],
};

/** The corners of all buildings. The first model holds them, and the second the villagers. */
function cornersOf(village: Village): BufferAttribute {
  const corners: number[] = [];
  for (const thing of village.model.children[0]?.children ?? []) {
    if (thing instanceof Mesh) corners.push(...thing.geometry.getAttribute('position').array);
  }
  return new BufferAttribute(new Float32Array(corners), 3);
}

function start(map = valley) {
  const effects = new Effects();
  const village = new Village(map, effects);
  const world = createWorld(valleyLevel, 1);
  /** Lets a dino in after losing lives, without moving it. */
  const lose = (lives: number, def: EnemyDef = raptor) => {
    world.lives -= lives;
    const enemy: Enemy = {
      id: 1,
      def,
      speed: 2,
      health: 1,
      distance: 20,
      previousDistance: 20,
      slowPercent: 0,
    };
    const dino = new DinoModel(def.id);
    village.enter(dino, enemy, 20, world);
    return dino;
  };
  const look = () => [...cornersOf(village).array].join();
  const shapes = () =>
    (village.model.children[0]?.children ?? []).map((thing) =>
      [...((thing as Mesh).geometry as BufferGeometry).getAttribute('position').array].join(),
    );
  const villagers = () =>
    village.model.children[1]?.children.filter(({ visible }) => visible) ?? [];
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * 20; i++) {
      effects.update(0.05);
      village.update(0.05);
    }
  };
  return { village, lose, look, shapes, villagers, run };
}

/** Long enough for any dino to attack its share and leave. */
const RAID = 60;

function hiddenCorners(village: Village, map: MapDef): number {
  const corners = cornersOf(village);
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
    const { village, lose, run } = start(map);
    expect(hiddenCorners(village, map)).toBe(0);
    lose(20);
    run(RAID);
    expect(hiddenCorners(village, map)).toBe(0);
  });

  it('breaks something new for every life lost, and is whole again after a reset', () => {
    const { village, lose, look, run } = start();
    const looks = [look()];
    for (let life = 0; life < valleyLevel.startingLives; life++) {
      lose(1);
      run(RAID);
      looks.push(look());
    }
    expect(new Set(looks).size).toBe(valleyLevel.startingLives + 1);
    village.reset();
    expect(look()).toBe(looks[0]);
  });

  it('has plenty to break, and little of it is the fence and the gate', () => {
    expect(new Set(breakables).size).toBe(breakables.length);
    expect(breakables.length).toBeGreaterThanOrEqual(30);
    expect(wall.length).toBeLessThanOrEqual(breakables.length / 4);
  });

  it('is all in ruins once every life is lost', () => {
    const { lose, shapes, run } = start();
    const whole = shapes();
    for (let life = 0; life < 20; life++) lose(1);
    run(RAID);
    expect(whole).toHaveLength(breakables.length);
    expect(shapes().filter((shape, i) => shape === whole[i])).toEqual([]);
  });

  it.each([compy, raptor, triceratops])('is damaged all over by a few of the kind $id', (def) => {
    const { lose, shapes, run } = start();
    const whole = shapes();
    for (let lives = 0; lives < 9; lives += def.livesLost) lose(def.livesLost, def);
    run(RAID);
    const after = shapes();
    const broken = breakables.filter((_, i) => after[i] !== whole[i]);
    expect(broken.length).toBeGreaterThan(8);
    expect(broken.filter((thing) => wall.includes(thing)).length).toBeLessThan(broken.length / 2);
    expect(broken.some(({ x }) => x > 6)).toBe(true);
    expect(broken.some(({ z }) => z > 1) && broken.some(({ z }) => z < -1)).toBe(true);
  });

  it('breaks things only when the dino reaches them', () => {
    const { lose, look, run } = start();
    const whole = look();
    lose(1);
    run(1);
    expect(look()).toBe(whole);
    run(3);
    expect(look()).not.toBe(whole);
  });

  it('looks the same however the same lives were lost', () => {
    const [together, apart] = [start(), start()];
    together.lose(5);
    for (const lives of [1, 3, 1]) apart.lose(lives);
    together.run(RAID);
    apart.run(RAID);
    expect(together.look()).toBe(apart.look());
  });
});

describe('a raid', () => {
  it.each([compy, raptor, triceratops])('leads a $id off the road to its favorite', (def) => {
    const { lose, run } = start();
    const { position } = lose(def.livesLost, def).model;
    const exit = exitOf(valley);
    const [favorite] = favorites[dinoLook(def.id).raid.favorite];
    if (!favorite) throw new Error('It has no favorite');
    expect(Math.abs(favorite.from.z)).toBeGreaterThan(0.5);
    let closest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 200; i++) {
      run(0.05);
      const [dx, dz] = [position.x - exit.x, position.z - exit.y];
      closest = Math.min(closest, Math.hypot(dx - favorite.from.x, dz - favorite.from.z));
    }
    expect(closest).toBeLessThan(0.1);
    expect(position.z).toBeCloseTo(exit.y);
  });

  it('takes what is left once the favorites are gone', () => {
    const { lose, run, look } = start();
    for (let i = 0; i < 5; i++) lose(1, compy);
    run(RAID);
    const before = look();
    lose(1, compy);
    run(RAID);
    expect(look()).not.toBe(before);
  });

  it('gives a small dino a basket to carry, but not a raptor', () => {
    const { lose, run } = start();
    const parts = (dino: DinoModel) => {
      let count = 0;
      dino.model.traverse(() => count++);
      return count;
    };
    const [thief, brute] = [lose(1, compy), lose(1, raptor)];
    const before = [parts(thief), parts(brute)];
    run(5);
    expect(parts(thief)).toBeGreaterThan(before[0] ?? 0);
    expect(parts(brute)).toBe(before[1]);
  });
});

describe('villagers', () => {
  it('hide while dinos are in the village, and come back afterwards', () => {
    const { lose, villagers, run } = start();
    expect(villagers()).toHaveLength(3);
    lose(1);
    run(3);
    expect(villagers()).toHaveLength(0);
    run(RAID);
    expect(villagers()).toHaveLength(3);
  });

  it('stay away from ruins until a new game', () => {
    const { village, lose, villagers, run } = start();
    lose(20);
    run(RAID);
    expect(villagers()).toHaveLength(0);
    village.reset();
    expect(villagers()).toHaveLength(3);
  });
});

describe('a dino that got through', () => {
  it('walks straight on from the end of the path at its own speed, then is gone', () => {
    const raid = new Raid(new DinoModel('raptor'), 2, exitOf(valley), 20);
    const { position } = raid.model;
    expect(position.x).toBe(13);
    expect(position.y).toBeCloseTo(0);
    expect(raid.update(1)).toBe(true);
    expect(position.x).toBeCloseTo(15);
    expect(position.z).toBeCloseTo(3);
    // On the ground.
    expect(position.y).toBeCloseTo(0);
    expect(raid.update(EXIT_WALK / 2)).toBe(false);
  });
});
