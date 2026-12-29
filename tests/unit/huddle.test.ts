import { describe, expect, it } from 'vitest';
import { raptor, sinosauropteryx } from '../../src/data/enemies';
import { catapult, spearThrower } from '../../src/data/towers';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { least, radius, lessHarmPercent, scatteredSeconds } = sinosauropteryx.huddles;
const reaches = 1 - lessHarmPercent / 100;
const [, , hornetNest] = catapult.upgrades;

/** Dinos that stand still at these distances along a straight road that leads towards the tower. */
function start(distances: readonly number[], tower: TowerDef = spearThrower): World {
  const world = fight(tower, { x: 7, y: 0 }, distances, sinosauropteryx);
  for (const enemy of world.enemies) Object.assign(enemy, { speed: 0 });
  return world;
}

/** As close as three can be, and still a ball. */
const ball = [6, 6 - radius / 3, 6 - (radius * 2) / 3];

const huddled = (world: World) => world.enemies.map((enemy) => enemy.huddled);

/** Steps until something is hit, and returns the harm of each hit. */
function firstHits(world: World): readonly number[] {
  for (let i = 0; i < 200; i++) {
    const hits = stepWorld(world).flatMap((event) =>
      event.type === 'dinoHit' ? [event.harm] : [],
    );
    if (hits.length > 0) return hits;
  }
  return [];
}

describe('Sinosauropteryx', () => {
  it('press together where enough of them are close', () => {
    expect(ball).toHaveLength(least);
    const world = start(ball);
    stepWorld(world);
    expect(huddled(world)).toEqual([true, true, true]);
    const two = start(ball.slice(1));
    stepWorld(two);
    expect(huddled(two)).toEqual([false, false]);
    const loose = start([6, 6 - radius - 0.1, 6 - 2 * radius - 0.2]);
    stepWorld(loose);
    expect(huddled(loose)).toEqual([false, false, false]);
  });

  it('do not press together with other kinds', () => {
    const world = start(ball);
    const [, , last] = world.enemies;
    Object.assign(last ?? {}, { def: raptor });
    stepWorld(world);
    expect(huddled(world)).toEqual([false, false, false]);
  });

  it('take less harm from spears in a ball', () => {
    const { damage } = spearThrower.attack;
    expect(firstHits(start(ball))).toEqual([damage * reaches]);
    expect(firstHits(start([6]))).toEqual([damage]);
  });

  it('take less harm from poison in a ball', () => {
    const tower = { id: 1, def: spearThrower };
    const loses = (distances: readonly number[]) => {
      const world = start(distances, { ...spearThrower, range: 0 });
      const [first] = world.enemies;
      if (!first) throw new Error('There is none');
      first.poison = { poison: { harmPerSecond: 10, seconds: 5 }, tower, stepsLeft: 100 };
      stepWorld(world);
      return sinosauropteryx.health - first.health;
    };
    expect(loses([6])).toBeCloseTo(10 * STEP_SECONDS);
    expect(loses(ball)).toBeCloseTo(10 * STEP_SECONDS * reaches);
  });

  it('take all the harm of a stone, which scatters them for a while', () => {
    const world = start(ball, catapult);
    const { damage } = catapult.attack;
    const types = new Set<string>();
    let hits = 0;
    while (hits === 0) {
      for (const event of stepWorld(world)) {
        types.add(event.type);
        if (event.type === 'dinoHit') hits = event.harm;
      }
    }
    expect(hits).toBe(damage);
    expect(types).toContain('huddleBroken');
    expect(huddled(world)).toEqual([false, false, false]);
    world.towers = [];
    for (let i = 1; i < toSteps(scatteredSeconds); i++) stepWorld(world);
    expect(huddled(world)).toEqual([false, false, false]);
    stepWorld(world);
    expect(huddled(world)).toEqual([true, true, true]);
  });

  it('are not scattered by a nest of hornets', () => {
    const world = start(ball, hornetNest);
    expect(firstHits(world).length).toBeGreaterThan(0);
    expect(world.enemies.every(({ scattered }) => scattered === 0)).toBe(true);
  });

  it('take less harm from the swarm in a ball', () => {
    const { swarm } = hornetNest.attack;
    /** What a swarm does in a second to those at these places. */
    const stung = (distances: readonly number[]) => {
      const world = start(distances, hornetNest);
      world.towers = [];
      stepWorld(world);
      const tower = { id: 1, def: hornetNest };
      world.swarms = [{ id: 1, swarm, tower, at: { x: 6, y: 0 }, stepsLeft: 1000 }];
      for (let i = 0; i < toSteps(0.5); i++) stepWorld(world);
      return world.enemies.map(({ suffered }) => suffered);
    };
    const [alone = 0] = stung([6]);
    expect(alone).toBeGreaterThan(0);
    for (const harm of stung(ball)) expect(harm).toBeCloseTo(alone * reaches);
  });

  it('stay scattered in a saved game', () => {
    const world = start(ball, catapult);
    firstHits(world);
    const saved = JSON.parse(JSON.stringify(saveWorld(world)));
    expect(loadWorld(world.level, saved).enemies).toEqual(world.enemies);
  });
});
