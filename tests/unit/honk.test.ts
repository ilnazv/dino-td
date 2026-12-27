import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { pachycephalosaurus, parasaurolophus, triceratops } from '../../src/data/enemies';
import { catapult, tarSprayer } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { pointAt } from '../../src/sim/path';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import { applyCommand, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { everySeconds, standsSeconds, radius, fasterPercent, seconds } = parasaurolophus.honk;
/** As slow as `fight` makes its dinos. */
const SLOW = 0.01;

/** Dinos at these distances, of which only the first can honk, and no tower. */
function start(...distances: number[]): World {
  const world = fight(tarSprayer, { x: 11, y: 4 }, distances, parasaurolophus);
  applyCommand(world, { type: 'sellTower', id: 1 });
  world.enemies.forEach((enemy, i) => {
    Object.assign(enemy, { speed: SLOW, ...(i > 0 && { def: triceratops }) });
    enemy.honkIn = toSteps(everySeconds);
  });
  return world;
}

function enemyAt(world: World, i: number): Enemy {
  const enemy = world.enemies[i];
  if (!enemy) throw new Error(`No dino ${i}`);
  return enemy;
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();

/** Steps in which one honks. */
function honks(world: World, steps: number): number[] {
  const when: number[] = [];
  for (let i = 1; i <= steps; i++) {
    if (step(world).some(({ type }) => type === 'dinoHonked')) when.push(i);
  }
  return when;
}

/** Tiles per second of each dino in the next step. */
function speeds(world: World): number[] {
  const before = world.enemies.map(({ distance }) => distance);
  step(world);
  return world.enemies.map(({ distance }, i) => (distance - (before[i] ?? 0)) / STEP_SECONDS);
}

const every = toSteps(everySeconds);

describe('a Parasaurolophus', () => {
  it('honks again and again, and stands still meanwhile', () => {
    const world = start(3);
    expect(honks(world, 2 * every)).toEqual([every, 2 * every]);
    // It stood in the step of the honk already.
    for (let i = 1; i < toSteps(standsSeconds); i++) expect(speeds(world)).toEqual([0]);
    expect(speeds(world)[0]).toBeCloseTo(SLOW);
  });

  it('makes others near it hurry for a while, but not itself or those further away', () => {
    const world = start(4, 4 - 0.8 * radius, 4 - 1.2 * radius);
    honks(world, every);
    const fast = SLOW * (1 + fasterPercent / 100);
    for (let i = 1; i < toSteps(seconds); i++) {
      const [, near, far] = speeds(world);
      expect(near).toBeCloseTo(fast);
      expect(far).toBeCloseTo(SLOW);
    }
    expect(speeds(world)[1]).toBeCloseTo(SLOW);
    expect(enemyAt(world, 0).hurry).toBeNull();
  });

  it('makes them hurry through tar as well, but one that is held stands still', () => {
    const world = fight(tarSprayer, { x: 7, y: 0 }, [5.5, 5], parasaurolophus);
    const near = enemyAt(world, 1);
    Object.assign(near, { def: triceratops, speed: SLOW });
    const slowed = SLOW * (1 - tarSprayer.attack.slowPercent / 100);
    step(world);
    expect(speeds(world)[1]).toBeCloseTo(slowed, 5);
    near.hurry = { fasterPercent, stepsLeft: 60 };
    expect(speeds(world)[1]).toBeCloseTo(SLOW * (1 + fasterPercent / 100), 5);
    near.held = 2;
    expect(speeds(world)[1]).toBe(0);
    near.hurry = null;
    near.held = 0;
    expect(speeds(world)[1]).toBeCloseTo(slowed, 5);
  });

  it('does not add up with another one or with a charge', () => {
    const world = start(4, 3.5, 3);
    Object.assign(enemyAt(world, 1), { def: parasaurolophus });
    honks(world, every);
    expect(speeds(world)[2]).toBeCloseTo(SLOW * (1 + fasterPercent / 100));
    const charger = enemyAt(world, 2);
    Object.assign(charger, { def: pachycephalosaurus, charging: 10 });
    expect(speeds(world)[2]).toBeCloseTo(
      SLOW * (1 + pachycephalosaurus.charge.fasterPercent / 100),
    );
  });

  it('waits until it is on the map, and while it is held', () => {
    const world = start(-3);
    expect(honks(world, 2 * every)).toEqual([]);
    enemyAt(world, 0).distance = 2;
    enemyAt(world, 0).held = 90;
    expect(honks(world, every + 90)).toEqual([every + 90]);
  });

  it('neither honks nor waits while hornets sting it', () => {
    const { swarm } = catapult.upgrades[2].attack;
    const world = start(4);
    const sting = (x: number) => {
      const tower = { id: 1, def: catapult.upgrades[2] };
      const place = pointAt(world.level.map.path, 4);
      world.swarms = [
        {
          id: 1,
          at: { ...place, x: place.x + x },
          swarm: { ...swarm, harmPerSecond: 1 },
          tower,
          stepsLeft: 90,
        },
      ];
    };
    sting(0.9 * swarm.radius);
    expect(honks(world, every + 90)).toEqual([every + 90]);
    sting(1.1 * swarm.radius);
    expect(honks(world, every)).toEqual([every]);
  });

  it('goes on the same way in a saved game', () => {
    const world = start(4, 3.5);
    honks(world, every + 20);
    const loaded = loadWorld(
      {
        ...world.level,
        waves: [world.enemies.map(({ def }) => ({ enemy: def, count: 1, start: 0, interval: 1 }))],
      },
      structuredClone(saveWorld(world)),
    );
    step(world, 200);
    step(loaded, 200);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it('is drawn with one set of rings for each honk, not while paused', () => {
    const world = start(4);
    honks(world, every);
    const { map } = world.level;
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    const before = effects.model.children.length;
    herd.update(world, 1, 0);
    expect(effects.model.children.length).toBe(before);
    for (let i = 0; i < 20; i++) herd.update(world, 1, STEP_SECONDS);
    expect(effects.model.children.length).toBe(before + 1);
    for (let i = 0; i < 90; i++) effects.update(STEP_SECONDS);
    expect(effects.model.children.length).toBe(before);
  });
});
