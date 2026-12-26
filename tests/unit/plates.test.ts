import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { stegosaurus } from '../../src/data/enemies';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { dinoLooks } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { findTarget } from '../../src/sim/combat';
import type { GameEvent } from '../../src/sim/events';
import { formsOf } from '../../src/sim/forms';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { plates, health } = stegosaurus;
const AT = { x: 7, y: 0 };
const [, , poisonSpears] = spearThrower.upgrades;

const step = (world: World, steps = 1): GameEvent[] =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const start = (tower: TowerDef) => fight(tower, AT, [5], stegosaurus);

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is left');
  return enemy;
}

describe('a Stegosaurus', () => {
  it.each([spearThrower, catapult])(
    'loses a plate instead of health at each of its first hits by a $name',
    (tower) => {
      const world = start(tower);
      const events: GameEvent[] = [];
      while (first(world).plates > 0) {
        expect(first(world).health).toBe(health);
        events.push(...step(world));
      }
      expect(events.filter(({ type }) => type === 'plateLost')).toHaveLength(plates);
      expect(events.filter(({ type }) => type === 'dinoHit')).toEqual([]);
      while (!step(world).some(({ type }) => type === 'dinoHit'));
      expect(first(world).health).toBe(health - tower.attack.damage);
    },
  );

  it('is not poisoned or thrown back while it has plates', () => {
    const world = start(poisonSpears);
    while (first(world).plates > 0) {
      expect(first(world).poison).toBeNull();
      step(world);
    }
    expect(first(world).poison).toBeNull();
    step(world, 60);
    expect(first(world).poison).not.toBeNull();

    const thrower = formsOf(catapult).find(({ attack }) => 'throwsBack' in attack);
    if (!thrower) throw new Error('Nothing throws dinos back');
    const other = start(thrower);
    while (first(other).plates === plates) step(other);
    expect(first(other).thrownBack).toBe(0);
  });

  it('is harmed through its plates by lava, hornets and poison that spreads', () => {
    const lava = tarSprayer.upgrades.find(({ attack }) => 'burns' in attack);
    const nest = catapult.upgrades.find(({ attack }) => 'swarm' in attack);
    if (!lava || !nest || !('swarm' in nest.attack)) throw new Error('No lava or hornets');
    const burning = start(lava);
    step(burning, 60);

    const stung = start(spearThrower);
    applyCommand(stung, { type: 'sellTower', id: 1 });
    const tower = { id: 1, def: nest };
    stung.swarms = [{ id: 1, swarm: nest.attack.swarm, tower, at: { x: 5, y: 0 }, stepsLeft: 60 }];
    step(stung, 60);

    // As it gets it from another dino that was poisoned.
    const poisoned = start(spearThrower);
    applyCommand(poisoned, { type: 'sellTower', id: 1 });
    first(poisoned).poison = { poison: poisonSpears.attack.poison, tower, stepsLeft: 60 };
    step(poisoned, 60);

    for (const world of [burning, stung, poisoned]) {
      expect(first(world)).toMatchObject({ plates });
      expect(first(world).health).toBeLessThan(health);
    }
  });

  it('is still aimed at when its plates will block the spears on their way', () => {
    const world = start(spearThrower);
    const [tower] = world.towers;
    if (!tower) throw new Error('No tower');
    const enemy = first(world);
    enemy.health = 1;
    enemy.plates = 1;
    while (world.shots.length === 0) step(world);
    const [shot] = world.shots;
    if (!shot) throw new Error('No spear');
    expect(findTarget(world, tower)).toBe(enemy);
    // The second one will defeat it.
    world.shots.push({ ...shot, id: 99, age: 0 });
    expect(findTarget(world, tower)).toBeNull();
  });

  it('only counts the spears that arrive after its plates are gone', () => {
    const world = start(spearThrower);
    const [tower] = world.towers;
    if (!tower) throw new Error('No tower');
    while (world.shots.length === 0) step(world);
    const [shot] = world.shots;
    if (!shot) throw new Error('No spear');
    Object.assign(first(world), { plates: 1, health: 50 });
    // The strong one was thrown last, but arrives first, at the plate.
    world.shots = [
      { ...shot, id: 98, age: 0, damage: 10 },
      { ...shot, id: 99, age: shot.duration - 1, damage: 500 },
    ];
    expect(findTarget(world, tower)).toBe(first(world));
  });

  it('goes on the same way in a saved game', () => {
    const world = start(spearThrower);
    step(world, 100);
    expect(first(world).plates).toBeLessThan(plates);
    const loaded = loadWorld(world.level, structuredClone(saveWorld(world)));
    step(world, 200);
    step(loaded, 200);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it.each(dinoLooks('stegosaurus'))('has as many plates to lose as $name', ({ name }) => {
    const dino = new DinoModel('stegosaurus', name);
    expect(dino.keepPlates(plates)).toEqual([]);
    expect(dino.keepPlates(plates - 1)).toHaveLength(1);
    expect(dino.keepPlates(plates - 1)).toEqual([]);
    expect(dino.keepPlates(0)).toHaveLength(plates - 1);
  });

  it('is drawn with a plate that flies off from where it was and lies on the ground', () => {
    const world = start(spearThrower);
    const { map } = world.level;
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    herd.update(world, 1, STEP_SECONDS);
    const before = effects.model.children.length;
    first(world).plates--;
    herd.update(world, 1, STEP_SECONDS);
    expect(effects.model.children.length).toBe(before + 1);
    const plate = effects.model.children.at(-1);
    // It is one from the back.
    expect(plate?.position.x).toBeGreaterThan(4);
    expect(plate?.position.x).toBeLessThan(5);
    expect(plate?.position.y).toBeGreaterThan(0.6);
    for (let i = 0; i < toSteps(0.8); i++) effects.update(STEP_SECONDS);
    expect(plate?.position.y).toBeLessThan(0.1);
    for (let i = 0; i < toSteps(0.8); i++) effects.update(STEP_SECONDS);
    expect(effects.model.children.length).toBe(before);
  });
});
