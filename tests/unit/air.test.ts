import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { compy, pteranodon } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { findTarget } from '../../src/sim/combat';
import { formsOf } from '../../src/sim/forms';
import { placeOf } from '../../src/sim/shortcut';
import type { EnemyDef, LevelDef, MapDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, type Enemy, stepWorld, type World } from '../../src/sim/world';

/** The road goes 10 tiles right, 6 down and 10 back. */
const map: MapDef = {
  id: 'bend',
  width: 13,
  height: 9,
  path: [
    { x: 0, y: 1 },
    { x: 10, y: 1 },
    { x: 10, y: 7 },
    { x: 0, y: 7 },
  ],
};
/** Behind the bend, long past the tower. */
const PAST = 22;
/** So tough that nothing defeats it, and it does not pay. */
const flyer = { ...pteranodon, health: 1e6 };
const forms = [spearThrower, catapult, tarSprayer].flatMap(formsOf);
const straight = forms.filter(({ attack }) => attack.kind === 'direct');
const others = forms.filter(({ attack }) => attack.kind !== 'direct');

function start(enemy: EnemyDef = flyer, tower?: TowerDef, on: Partial<LevelDef> = {}): World {
  const level: LevelDef = {
    ...valleyLevel,
    map,
    approach: 0,
    startingMoney: 1e5,
    towers: [tower ?? spearThrower],
    waves: [[{ enemy, count: 1, start: 0, interval: 1 }]],
    ...on,
  };
  const world = createWorld(level, 1);
  if (tower) applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x: 5, y: 2 } });
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is there');
  return enemy;
}

/** Steps until the first dino is this far. */
function flyTo(world: World, distance: number): void {
  while (first(world).distance < distance) stepWorld(world);
}

describe('a dino that flies', () => {
  it('follows the road', () => {
    const world = start();
    flyTo(world, 12);
    expect(placeOf(world, first(world)).x).toBe(10);
  });

  it.each(straight)('is hit by what is thrown straight: $name', (tower) => {
    const world = start(flyer, tower);
    flyTo(world, PAST);
    expect(first(world).health).toBeLessThan(flyer.health);
  });

  it.each(others)('is out of reach of all else: $name', (tower) => {
    const world = start(flyer, tower);
    const [built] = world.towers;
    while (first(world).distance < PAST) {
      stepWorld(world);
      expect(built && findTarget(world, built)).toBeNull();
      expect(first(world)).toMatchObject({
        health: flyer.health,
        slowPercent: 0,
        tar: null,
        brew: null,
        held: 0,
        thrownBack: 0,
      });
    }
  });

  it('is not hit by a stone that was meant for a dino below it', () => {
    const both = [flyer, { ...compy, health: 1e6, speed: flyer.speed }];
    const waves = [both.map((enemy) => ({ enemy, count: 1, start: 0, interval: 1 }))];
    const world = start(flyer, catapult, { waves });
    const [above, below] = world.enemies;
    while (world.enemies.length === 2) stepWorld(world);
    expect(above?.health).toBe(flyer.health);
    expect(below?.health).toBeLessThan(1e6);
  });
});

describe('the simulated players', () => {
  it('expect harm only from towers that throw straight', () => {
    const guess = (def: TowerDef) => {
      const world = start(flyer, undefined, { towers: [def] });
      const wave = [{ enemy: pteranodon, count: 5, start: 0, interval: 1 }];
      return forecast(world, [{ def, tile: { x: 5, y: 2 } }], wave);
    };
    expect(guess(spearThrower)).toBeGreaterThan(0);
    expect(guess(catapult)).toBe(0);
    expect(guess(tarSprayer)).toBe(0);
  });
});

describe('a drawn dino that flies', () => {
  it('is hit high above the ground, unlike one that walks', () => {
    for (const enemy of [flyer, compy]) {
      const world = start(enemy);
      const effects = new Effects();
      const village = new Village(map, effects);
      const herd = new Herd(map.path, effects, new Quaternion(), village, {}, map);
      herd.update(world, 1, 0);
      const height = herd.positionOf(first(world).id)?.height ?? 0;
      expect(height > 1.2).toBe(enemy === flyer);
    }
  });
});
