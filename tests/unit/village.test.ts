import { BufferAttribute, type BufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { compy, enemies, raptor, triceratops } from '../../src/data/enemies';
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
  VILLAGE,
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
      wave: 1,
      speed: 2,
      health: 1,
      distance: 20,
      previousDistance: 20,
      sideTrack: null,
      slowPercent: 0,
      suffered: 0,
      charging: null,
      plates: 0,
      honkIn: 0,
      honking: 0,
      spitIn: 0,
      aiming: 0,
      swingIn: 0,
      swinging: 0,
      clubbed: null,
      stompIn: 0,
      stomping: 0,
      slabs: 0,
      dugOut: 0,
      stunned: 0,
      falling: 0,
      loaded: false,
      loot: 0,
      robbed: [],
      eating: 0,
      meals: 0,
      huddled: false,
      scattered: 0,
      blizzardIn: 0,
      clawsIn: null,
      raking: 0,
      roarIn: 0,
      roaring: 0,
      roarsTo: 0,
      devourIn: 0,
      devouring: 0,
      prey: null,
      layIn: 0,
      laying: 0,
      laid: 0,
      hurry: null,
      poison: null,
      thrownBack: 0,
      firm: 0,
      brew: null,
      burning: 0,
      warmed: 0,
      tar: null,
      held: 0,
      holdable: 0,
    };
    const dino = new DinoModel(def.id);
    village.enter(dino, enemy, { distance: 20, aside: 0 }, world);
    return dino;
  };
  const look = () => [...cornersOf(village).array].join();
  const shapes = () =>
    (village.model.children[0]?.children ?? []).map((thing) =>
      [...((thing as Mesh).geometry as BufferGeometry).getAttribute('position').array].join(),
    );
  const villagers = () =>
    village.model.children[1]?.children.filter(({ name }) => name === 'villager') ?? [];
  /** `nearest` is how far the closest dino on the path is from its end. */
  const run = (seconds: number, nearest = Number.POSITIVE_INFINITY) => {
    for (let i = 0; i < seconds * 20; i++) {
      effects.update(0.05);
      village.update(0.05, nearest);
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

  it.each(enemies)('loses one thing only to a $id, however many still stand', (def) => {
    const { lose, shapes, run } = start();
    let before = shapes();
    expect(before).toHaveLength(breakables.length);
    for (let i = 0; i < 3; i++) {
      lose(def.livesLost, def);
      run(RAID);
      const after = shapes();
      expect(after.filter((shape, at) => shape !== before[at])).toHaveLength(1);
      before = after;
    }
  });

  it('loses a whole hut to one dino that costs many lives, but not to one that costs a single life', () => {
    const [hut] = favorites.homes;
    if (!hut) throw new Error('There is no hut');
    const at = breakables.indexOf(hut);
    const shapeAfter = (...lives: number[]) => {
      const { lose, shapes, run } = start();
      for (const livesLost of lives) lose(livesLost, { ...triceratops, livesLost });
      run(RAID);
      return shapes()[at];
    };
    expect(shapeAfter(3)).not.toBe(shapeAfter(1));
    expect(shapeAfter(3)).toBe(shapeAfter(10));
  });

  it.each([compy, raptor, triceratops])('is damaged all over by a few of the kind $id', (def) => {
    const { lose, shapes, run } = start();
    const whole = shapes();
    for (let i = 0; i < 9; i++) lose(def.livesLost, def);
    run(RAID);
    const after = shapes();
    const broken = breakables.filter((_, i) => after[i] !== whole[i]);
    expect(broken).toHaveLength(9);
    expect(broken.filter((thing) => wall.includes(thing)).length).toBeLessThan(broken.length / 2);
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
  const exit = exitOf(valley);
  type Person = ReturnType<ReturnType<typeof start>['villagers']>[number];
  const visible = (people: readonly Person[]) => people.filter((person) => person.visible);
  /** Those that a dino on the road would see. */
  const inTheOpen = (people: readonly Person[]) =>
    visible(people).filter(({ position }) => Math.abs(position.z - exit.y) < 1);

  it('are busy while no dino is near', () => {
    const { villagers, run } = start();
    expect(villagers().length).toBeGreaterThanOrEqual(6);
    run(20, 12);
    expect(visible(villagers())).toHaveLength(villagers().length);
    for (const { position } of villagers()) {
      expect(position.x).toBeGreaterThan(exit.x + VILLAGE.near);
      expect(position.x).toBeLessThan(exit.x + VILLAGE.far);
      expect(Math.abs(position.z - exit.y)).toBeLessThan(VILLAGE.side);
    }
  });

  it('jump and then hide before the first dino is at the gate', () => {
    const { villagers, run } = start();
    run(1, 12);
    let highest = 0;
    for (let i = 0; i < 15; i++) {
      run(0.05, 3.5);
      highest = Math.max(highest, ...villagers().map(({ position }) => position.y));
    }
    expect(highest).toBeGreaterThan(0.3);
    // The fastest dino needs this long from there to the gate.
    run((6 + VILLAGE.near) / raptor.speed - 0.75, 3.5);
    expect(inTheOpen(villagers())).toEqual([]);
  });

  it('peek out of huts and from behind the storehouse until these break', () => {
    const { village, lose, villagers, run } = start();
    run(5, 3);
    const peeking = new Set<Person>();
    const ducking = new Set<Person>();
    for (let i = 0; i < 100; i++) {
      run(0.05, 3);
      for (const person of villagers()) (person.visible ? peeking : ducking).add(person);
    }
    expect(ducking.size).toBe(villagers().length);
    expect(peeking.size).toBeGreaterThanOrEqual(4);
    expect(peeking.size).toBeLessThan(villagers().length);
    // One for every hut, the cart and the storehouse.
    for (const _ of favorites.homes) lose(3, triceratops);
    run(40, 3);
    for (let i = 0; i < 100; i++) {
      run(0.05, 3);
      expect(visible(villagers())).toEqual([]);
    }
    village.reset();
    expect(visible(villagers())).toHaveLength(villagers().length);
  });

  it.each([0.6, 1, 3])('come back home after %s seconds of danger', (danger) => {
    const { villagers, run } = start();
    const homes = () => villagers().map(({ position }) => [position.x, position.z]);
    const before = homes();
    run(danger, 3);
    run(40);
    const after = homes();
    // Two of them walk about.
    const home = before.filter(([x = 0, z = 0], i) => {
      const [atX = 0, atZ = 0] = after[i] ?? [];
      return Math.hypot(atX - x, atZ - z) < 0.05;
    });
    expect(home.length).toBeGreaterThanOrEqual(before.length - 2);
  });

  it('come back after a raid', () => {
    const { lose, villagers, run } = start();
    lose(1);
    run(3);
    expect(inTheOpen(villagers())).toEqual([]);
    run(RAID);
    expect(inTheOpen(villagers()).length).toBeGreaterThanOrEqual(6);
  });

  it('stay away once every life is lost, until a new game', () => {
    const { village, lose, villagers, run } = start();
    lose(20);
    run(RAID);
    expect(inTheOpen(villagers())).toEqual([]);
    village.reset();
    expect(visible(villagers())).toHaveLength(villagers().length);
  });
});

describe('a dino that got through', () => {
  it('walks straight on from the end of the path at its own speed, then is gone', () => {
    const raid = new Raid(new DinoModel('raptor'), 2, exitOf(valley), { distance: 20, aside: 0 });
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
