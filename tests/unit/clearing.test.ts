import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { obstacles as allObjects, boulder, log } from '../../src/data/obstacles';
import { spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Crew } from '../../src/render/themes/jungle/clearing/crew';
import { Footing } from '../../src/render/themes/jungle/clearing/footing';
import { jobFor } from '../../src/render/themes/jungle/clearing/jobs';
import type { Spot } from '../../src/render/themes/jungle/clearing/worker';
import { hasLight } from '../../src/sim/light';
import { wavesToClear } from '../../src/sim/obstacles';
import { pathTiles, tileKey } from '../../src/sim/path';
import type { LevelDef, MapDef, ObstacleDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  type Obstacle,
  stepWorld,
  type World,
} from '../../src/sim/world';

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const tileAt = ({ x, z }: Spot): Vec2 => ({ x: Math.round(x) + 0, y: Math.round(z) + 0 });

/** Puts a tower on every tile that can have one. */
function fillWithTowers(world: World): void {
  world.money = Number.POSITIVE_INFINITY;
  const { width, height } = world.level.map;
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (canBuild(world, spearThrower.id, { x, y })) {
        applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: { x, y } });
      }
    }
  }
}

/** Where both stand at each moment of clearing an object. */
function placesFor(footing: Footing, object: Obstacle): (readonly [Spot, Spot])[] {
  const { def, tile } = object;
  const job = jobFor(def.id);
  const steps = 4 * wavesToClear(def);
  return Array.from({ length: steps }, (_, i) => {
    const parts = job.parts(1 - i / steps).map((part) => ({
      ...part,
      x: part.x + tile.x + (def.width - 1) / 2,
      z: part.z + tile.y + (def.depth - 1) / 2,
    }));
    const target = parts.at(-1);
    if (!target) throw new Error('Nothing to work on');
    const options = { reach: 0.5, others: parts.slice(0, -1) };
    const { side } = job;
    const first = footing.stand(object, target, { ...options, prefer: side, taken: null });
    const across = { x: -side.x, z: -side.z };
    return [
      first,
      footing.stand(object, target, { ...options, prefer: across, taken: first }),
    ] as const;
  });
}

describe.each(levels)('the ground on $name', (level) => {
  it.each([false, true])('has room for the crew at every object (full of towers: %s)', (full) => {
    const world = createWorld(level, 1);
    if (full) fillWithTowers(world);
    const footing = new Footing(level.map);
    footing.look(world);
    const road = pathTiles(level.map.path);
    for (const object of world.obstacles) {
      for (const [first, second] of placesFor(footing, object)) {
        expect(apart(first, second)).toBeGreaterThan(0.45);
        for (const spot of [first, second]) {
          const tile = tileAt(spot);
          const own =
            tile.x >= object.tile.x &&
            tile.y >= object.tile.y &&
            tile.x < object.tile.x + object.def.width &&
            tile.y < object.tile.y + object.def.depth;
          expect(
            own || canBuild(world, spearThrower.id, tile),
            `${object.def.name} ${tileKey(tile)}`,
          ).toBe(true);
          expect(road.has(tileKey(tile))).toBe(false);
        }
      }
    }
  });

  it('lets the crew walk from the hut to every object and back, around the others', () => {
    const world = createWorld(level, 1);
    const footing = new Footing(level.map);
    footing.look(world);
    for (const object of world.obstacles) {
      const [[place]] = placesFor(footing, object) as [readonly [Spot, Spot]];
      const there = footing.route(footing.home, place);
      expect(there.at(-1)).toEqual(place);
      const back = footing.route(place, footing.home);
      expect(back.at(-1)).toEqual(footing.home);
      for (const route of [
        [footing.home, ...there],
        [place, ...back],
      ]) {
        route.slice(1).forEach((to, i) => {
          const from = route[i] ?? to;
          for (let t = 0; t <= 1; t += 0.05) {
            const spot = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
            const { x, y } = tileAt(spot);
            const other = world.obstacles.find(
              ({ id, def, tile }) =>
                id !== object.id &&
                x >= tile.x &&
                y >= tile.y &&
                x < tile.x + def.width &&
                y < tile.y + def.depth,
            );
            expect(other?.def.name, `on the way to ${object.def.name}`).toBeUndefined();
          }
        });
      }
    }
  });
});

it('walks around campfires and crystals', () => {
  const map: MapDef = {
    ...valleyLevel.map,
    path: [
      { x: 0, y: 6 },
      { x: 9, y: 6 },
    ],
    width: 10,
    height: 7,
    obstacles: [],
    // A row of them, with a gap on the far side.
    dark: {
      lamp: 1.6,
      lights: [3, 4, 5, 6, 7, 8, 9].map((x) => ({
        kind: x % 2 ? 'crystal' : 'campfire',
        at: { x, y: 3 },
        radius: 2,
      })),
    },
  };
  const footing = new Footing(map);
  footing.look({ towers: [], obstacles: [] });
  const [from, to] = [
    { x: 7, z: 5 },
    { x: 7, z: 1 },
  ];
  const route = [from, ...footing.route(from, to)];
  expect(route.at(-1)).toEqual(to);
  route.slice(1).forEach((next, i) => {
    const last = route[i] ?? next;
    for (let t = 0; t <= 1; t += 0.05) {
      const spot = { x: last.x + (next.x - last.x) * t, z: last.z + (next.z - last.z) * t };
      expect(hasLight(map, tileAt(spot))).toBe(false);
    }
  });
});

describe('the crew on the map', () => {
  const level: LevelDef = { ...valleyLevel, startingLives: 1000 };
  const FRAME = 1 / 20;

  function play() {
    const world = createWorld(level, 1);
    const effects = new Effects();
    const crew = new Crew(level.map, effects);
    const model = new Object3D();
    const idOf = (def: ObstacleDef) => world.obstacles.find((each) => each.def === def)?.id ?? -1;
    const run = (seconds: number) => {
      for (let time = 0; time < seconds; time += FRAME) {
        crew.update(FRAME, world, world.crew ? { model, share: 1 } : null);
        effects.update(FRAME);
      }
    };
    const spots = () =>
      crew.model.children
        .filter(({ visible }) => visible)
        .map(({ position: { x, z } }) => ({ x, z }));
    return { world, crew, effects, model, idOf, run, spots };
  }

  it('comes out of the hut when sent, and waits at the object for the wave', () => {
    const { world, effects, model, idOf, run, spots } = play();
    run(1);
    expect(spots()).toHaveLength(0);
    applyCommand(world, { type: 'sendCrew', obstacle: idOf(boulder) });
    run(25);
    const { tile } = world.obstacles.find(({ def }) => def === boulder) as Obstacle;
    expect(spots()).toHaveLength(2);
    for (const spot of spots()) expect(apart(spot, { x: tile.x, z: tile.y })).toBeLessThan(1.1);
    expect(effects.model.children).toHaveLength(0);
    // Nobody has hit it yet.
    expect(model.quaternion.w).toBe(1);

    applyCommand(world, { type: 'startWave' });
    run(3);
    expect(effects.model.children.length).toBeGreaterThan(0);
  });

  it('goes home when called back, and when the object is gone', () => {
    const { world, idOf, run, spots } = play();
    applyCommand(world, { type: 'sendCrew', obstacle: idOf(log) });
    run(25);
    applyCommand(world, { type: 'callCrewBack' });
    run(1);
    expect(spots()).toHaveLength(2);
    run(25);
    expect(spots()).toHaveLength(0);

    const sentTo = idOf(boulder);
    applyCommand(world, { type: 'sendCrew', obstacle: sentTo });
    applyCommand(world, { type: 'startWave' });
    run(25);
    while (world.status === 'wave') stepWorld(world);
    expect(world.obstacles.some(({ id }) => id === sentTo)).toBe(false);
    run(1);
    expect(spots()).toHaveLength(2);
    run(25);
    expect(spots()).toHaveLength(0);
  });

  it.each(allObjects)('clears away: $name', (def) => {
    const object = { def, tile: { x: 1, y: 8 } };
    const bare: LevelDef = {
      ...level,
      map: { ...valleyLevel.map, obstacles: [object] },
    };
    const world = createWorld(bare, 1);
    const effects = new Effects();
    const crew = new Crew(bare.map, effects);
    const model = new Object3D();
    const run = (seconds: number) => {
      for (let time = 0; time < seconds; time += FRAME) {
        crew.update(FRAME, world, world.crew ? { model, share: 0.5 } : null);
        effects.update(FRAME);
      }
    };
    applyCommand(world, { type: 'sendCrew', obstacle: world.obstacles[0]?.id ?? -1 });
    run(1);
    expect(model.quaternion.w).toBe(1);
    let mostEffects = 0;
    for (let wave = 0; wave < wavesToClear(def); wave++) {
      applyCommand(world, { type: 'startWave' });
      for (let i = 0; i < 30; i++) {
        run(1);
        mostEffects = Math.max(mostEffects, effects.model.children.length);
        // Stays in sight, and nearly upright.
        expect(model.quaternion.w).toBeGreaterThan(0.9);
      }
      while (world.status === 'wave') stepWorld(world);
      expect(crew.model.children.some(({ visible }) => visible)).toBe(true);
    }
    expect(world.obstacles).toHaveLength(0);
    if (jobFor(def.id).way !== 'carry') expect(mostEffects).toBeGreaterThan(0);
    run(30);
    expect(crew.model.children.some(({ visible }) => visible)).toBe(false);
    expect(effects.model.children).toHaveLength(0);
    // What was shaken or pulled is straight again.
    expect(model.quaternion.w).toBe(1);
    expect(model.scale.y).toBe(1);
  });

  it('is back in the hut in a new game', () => {
    const { world, crew, idOf, run, spots } = play();
    applyCommand(world, { type: 'sendCrew', obstacle: idOf(log) });
    run(10);
    expect(spots()).toHaveLength(2);
    crew.reset();
    expect(spots()).toHaveLength(0);
  });
});
