import { describe, expect, it } from 'vitest';
import {
  broodMother,
  enemies,
  oryctodromeus,
  pteranodon,
  triceratops,
} from '../../src/data/enemies';
import { geysersAt } from '../../src/data/geysers';
import { valleyLevel } from '../../src/data/levels';
import { catapult, towers } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import { formsOf } from '../../src/sim/forms';
import { geyserState } from '../../src/sim/geysers';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, LevelDef, MapDef, Vec2 } from '../../src/sim/types';
import { applyCommand, createWorld, isOver, stepWorld, type World } from '../../src/sim/world';

const [
  {
    upgrades: [quakeTrebuchet],
  },
] = catapult.upgrades;
const AT = { x: 5, y: 3 };
const rules = geysersAt({ tile: AT, firstAfterSeconds: 8 });
const { everySeconds, throwsBack, firmSeconds, bubblesSeconds, steamsSeconds } = rules;

/** One wave of dinos on a straight road over the geyser. */
function start(
  enemy: EnemyDef,
  count = 1,
  extra: Partial<LevelDef> = {},
  softGround?: MapDef['softGround'],
): World {
  const level: LevelDef = {
    ...valleyLevel,
    approach: 0,
    startingMoney: 1e5,
    startingLives: 1000,
    waves: [[{ enemy, count, start: 0, interval: 1 / 60 }]],
    waveRewards: [],
    ...extra,
    map: {
      id: 'geyser',
      width: 14,
      height: 7,
      path: [
        { x: 0, y: AT.y },
        { x: 13, y: AT.y },
      ],
      geysers: rules,
      ...(softGround && { softGround }),
    },
  };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Steps until a geyser blows, and tells how many that took. */
function untilItBlows(world: World): number {
  for (let steps = 1; steps < 10_000; steps++) if (blew(stepWorld(world))) return steps;
  throw new Error('It never blew');
}
const blew = (events: readonly GameEvent[]) => events.some(({ type }) => type === 'geyserBlew');
const still = (def: EnemyDef) => ({ ...def, speed: 0.0001 });
const run = (world: World, seconds: number) => {
  for (let i = 0; i < toSteps(seconds); i++) stepWorld(world);
};
const place = (world: World, distances: readonly number[]) =>
  world.enemies.forEach((enemy, i) => {
    enemy.distance = distances[i] ?? 0;
  });

describe('a geyser', () => {
  it('blows on a steady count, after it has bubbled and then steamed', () => {
    const world = start(still(triceratops));
    const [geyser = { tile: AT, firstAfterSeconds: 0 }] = rules.places;
    expect(untilItBlows(world)).toBe(toSteps(geyser.firstAfterSeconds));
    const stages: string[] = [];
    const lengths: Record<string, number> = {};
    for (let i = 0; i < toSteps(everySeconds); i++) {
      const { stage, share } = geyserState(world, geyser);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
      if (stage !== stages.at(-1)) stages.push(stage);
      lengths[stage] = (lengths[stage] ?? 0) + 1;
      expect(blew(stepWorld(world))).toBe(i === toSteps(everySeconds) - 1);
    }
    expect(stages).toEqual(['calm', 'bubbles', 'steams']);
    expect(lengths.bubbles).toBe(toSteps(bubblesSeconds));
    expect(lengths.steams).toBe(toSteps(steamsSeconds));
  });

  it('is calm before the first wave, and stands still during a pause', () => {
    const world = start(still(triceratops));
    const [geyser = { tile: AT, firstAfterSeconds: 0 }] = rules.places;
    expect(geyserState(createWorld(world.level, 1), geyser).stage).toBe('calm');
    run(world, 7);
    const before = geyserState(world, geyser);
    applyCommand(world, { type: 'togglePause' });
    run(world, 5);
    expect(geyserState(world, geyser)).toEqual(before);
    expect(before.stage).toBe('steams');
  });

  it('throws back all dinos on it and no others, and harms none', () => {
    const world = start(still(triceratops), 4);
    stepWorld(world);
    run(world, 1);
    place(world, [6, 5.4, 4.8, 4]);
    untilItBlows(world);
    run(world, 1);
    const at = world.enemies.map(({ distance }) => distance);
    [6, 5.4 - throwsBack, 4.8 - throwsBack, 4].forEach((distance, i) => {
      expect(at[i]).toBeCloseTo(distance, 1);
    });
    expect(world.enemies.every(({ health }) => health === triceratops.health)).toBe(true);
  });

  it('never throws a boss', () => {
    const world = start({ ...still(broodMother), lays: undefined });
    run(world, 1);
    place(world, [5]);
    untilItBlows(world);
    run(world, 1);
    expect(world.enemies[0]?.distance).toBeCloseTo(5, 1);
  });

  it('does not reach a dino in its tunnel', () => {
    const ground = [{ from: { x: 4, y: AT.y }, to: { x: 7, y: AT.y } }];
    const thrown = [undefined, ground].map((soft) => {
      const world = start(still(oryctodromeus), 1, {}, soft);
      run(world, 1);
      place(world, [5]);
      untilItBlows(world);
      return (world.enemies[0]?.thrownBack ?? 0) > 0;
    });
    expect(thrown).toEqual([true, false]);
  });

  it('does not reach a dino in the air', () => {
    const world = start(still(pteranodon));
    run(world, 1);
    place(world, [5]);
    untilItBlows(world);
    expect(world.enemies[0]?.thrownBack).toBe(0);
  });

  it('does not reach a dino that flies over it', () => {
    const world = start(still(pteranodon));
    run(world, 1);
    place(world, [5]);
    untilItBlows(world);
    expect(world.enemies[0]?.thrownBack).toBe(0);
  });

  it('leaves alone what it has just thrown back, but only for a while', () => {
    const world = start(still(triceratops));
    run(world, 1);
    const thrown = [1, 2, 3, 4].map(() => {
      place(world, [5]);
      untilItBlows(world);
      return (world.enemies[0]?.thrownBack ?? 0) > 0;
    });
    // It blows every 8 seconds, and a dino stands firm for 10.
    expect(thrown).toEqual([true, false, true, false]);
  });

  it('leaves alone what a quake has just thrown back', () => {
    const enemy = { ...still(triceratops), health: 1e6 };
    const world = start(enemy, 1, { towers: [quakeTrebuchet] });
    run(world, 1);
    place(world, [5]);
    const tile: Vec2 = { x: 7, y: 2 };
    applyCommand(world, { type: 'buildTower', tower: quakeTrebuchet.id, tile });
    for (let i = 0; i < 600 && world.enemies[0]?.firm === 0; i++) stepWorld(world);
    expect(world.enemies[0]?.firm).toBe(toSteps(firmSeconds));
    for (const { id } of world.towers) applyCommand(world, { type: 'sellTower', id });
    run(world, 0.5);
    place(world, [5]);
    untilItBlows(world);
    expect(world.enemies[0]?.thrownBack).toBe(0);
  });

  it('goes on in the same way in a saved game', () => {
    const world = start(triceratops, 3);
    run(world, 9);
    const copy = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    run(world, 9);
    run(copy, 9);
    expect(saveWorld(copy)).toEqual(saveWorld(world));
  });
});

describe('no herd is held forever', () => {
  const slowest = Math.max(
    ...towers
      .flatMap(formsOf)
      .map(({ attack }) => (attack.kind === 'slow' ? attack.slowPercent : 0)),
  );

  it('as each dino has the time to get past the geyser, even in tar', () => {
    for (const { speed, boss } of enemies) {
      if (boss) continue;
      const walks = speed * 0.9 * (1 - slowest / 100) * firmSeconds;
      expect(walks).toBeGreaterThan(throwsBack + 2 * rules.radius);
    }
  });

  it('by geysers, quakes and tar together', () => {
    const [tar, idol] = [
      towers.find(({ id }) => id === 'tar'),
      towers.flatMap(formsOf).find(({ id }) => id === 'tarIdol'),
    ];
    if (!tar || !idol) throw new Error('There is no tar');
    // They cannot be brought down, so they are gone only once they have got through.
    const world = start({ ...triceratops, health: 1e9 }, 12, { towers: [quakeTrebuchet, idol] });
    for (const [tower, x, y] of [
      [quakeTrebuchet, 5, 1],
      [idol, 5, 2],
    ] as const)
      applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x, y } });
    expect(world.towers).toHaveLength(2);
    run(world, 180);
    expect(isOver(world)).toBe(true);
    expect(world.enemies).toHaveLength(0);
  });
});
