import { type BufferGeometry, type Mesh, Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { compy } from '../../src/data/enemies';
import { eruptionTrial } from '../../src/data/trials';
import { Effects } from '../../src/render/effects';
import { createGrid } from '../../src/render/grid';
import { Herd } from '../../src/render/herd';
import { LavaBeds } from '../../src/render/lavaBeds';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { Village } from '../../src/render/themes/jungle/village';
import { TrackArrows } from '../../src/render/trackArrows';
import { isOnOpenBed, lavaWaves, openBedAt } from '../../src/sim/eruptions';
import { shortcutOf } from '../../src/sim/shortcut';
import type { LevelDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const { map } = eruptionTrial;
/** Only the first bed, which erupts in wave 2, and one dino in each wave. */
const level: LevelDef = {
  ...eruptionTrial,
  map: { ...map, lavaBeds: map.lavaBeds?.slice(0, 1) },
  eruptions: [2],
  waves: Array.from({ length: 6 }, () => [{ enemy: compy, count: 1, interval: 1, start: 0 }]),
  startingLives: 100,
};
const startWave = (world: World) => applyCommand(world, { type: 'startWave' });

function worldIn(wave: number): World {
  const world = createWorld(level, 1);
  while (world.wave < wave) startWave(world);
  return world;
}

/** The corners of the first bed that are bright like lava, on this row of tiles or anywhere. */
function hotCorners(beds: LavaBeds, row?: number): number {
  const { geometry } = beds.model.children[0] as Mesh<BufferGeometry>;
  const [at, color] = [geometry.getAttribute('position'), geometry.getAttribute('color')];
  let hot = 0;
  for (let i = 0; i < at.count; i++) {
    const isHere = row === undefined || Math.abs(at.getZ(i) - row) < 0.3;
    if (isHere && color.getW(i) > 0.9 && color.getX(i) > 0.75) hot++;
  }
  return hot;
}

/** As it is drawn when a game is opened in this wave. */
function drawnIn(wave: number): LavaBeds {
  const beds = new LavaBeds(level.map);
  beds.update(worldIn(wave), 0);
  return beds;
}

describe('the drawing of a lava bed', () => {
  it('is dark at first, has cracks that glow a wave ahead, and is bright with lava', () => {
    const [quiet, glows, lava] = [0, 1, 2].map((wave) => hotCorners(drawnIn(wave)));
    expect(quiet).toBe(0);
    expect(glows).toBeGreaterThan(20);
    expect(lava).toBeGreaterThan(5 * (glows ?? 0));
  });

  it('is dark again once it is rock', () => {
    expect(hotCorners(drawnIn(4))).toBe(0);
  });

  it('fills up over some seconds, and not at once', () => {
    const beds = drawnIn(1);
    const world = worldIn(2);
    beds.update(world, 0.1);
    const before = hotCorners(beds);
    for (let i = 0; i < 40; i++) beds.update(world, 0.1);
    expect(hotCorners(beds)).toBeGreaterThan(3 * before);
  });

  it('leaves the road free until the last dino that was on it is across', () => {
    const world = worldIn(1);
    const { returns = 0, leaves = 0 } = shortcutOf(level.map, { sideTrack: 0 }) ?? {};
    while ((world.enemies[0]?.distance ?? 0) <= leaves) stepWorld(world);
    startWave(world);
    const beds = new LavaBeds(level.map);
    const wait = () => {
      for (let i = 0; i < 40; i++) beds.update(world, 0.1);
      return hotCorners(beds, 4);
    };
    const before = wait();
    while ((world.enemies[0]?.distance ?? returns) < returns) stepWorld(world);
    expect(wait()).toBeGreaterThan(5 * before);
  });

  it('starts anew with a new game', () => {
    const beds = drawnIn(2);
    beds.reset();
    beds.update(worldIn(0), 0);
    expect(hotCorners(beds)).toBe(0);
  });
});

describe('a dino that walks around lava', () => {
  it('is drawn on the side track, and never jumps', () => {
    const effects = new Effects();
    const herd = new Herd(level.map.path, effects, new Quaternion(), new Village(map, effects));
    const world = worldIn(2);
    let last = null;
    let furthest = 0;
    const seen = () => world.enemies.find(({ wave }) => wave === 2);
    while ((seen()?.distance ?? 0) < 12) {
      stepWorld(world);
      herd.update(world, 1, 1 / 60);
      const walker = seen();
      const at = walker && herd.positionOf(walker.id);
      if (!at) continue;
      if (last) expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(0.12);
      last = at;
      furthest = Math.max(furthest, at.y);
    }
    expect(furthest).toBeGreaterThan(6.5);
    expect(last?.y).toBeLessThan(4.6);
  });
});

describe('pointing at a lava bed', () => {
  it('shows arrows along its side track, and none for a bed that has cooled', () => {
    const arrows = new TrackArrows(map);
    // The others are those behind the forks.
    const shown = () =>
      arrows.model.children.filter((_, i) => i % 2 === 0).map(({ visible }) => visible);
    expect(shown()).toEqual([false, false]);
    arrows.update(worldIn(1), openBedAt(worldIn(1), { x: 5, y: 2 }), 0.1);
    expect(shown()).toEqual([true, false]);
    arrows.update(worldIn(4), openBedAt(worldIn(4), { x: 5, y: 2 }), 0.1);
    expect(shown()).toEqual([false, false]);
  });

  it('knows in which waves the lava lies there, and nothing beside it', () => {
    expect(lavaWaves(eruptionTrial, 0)).toEqual({ from: 2, until: 4 });
    expect(openBedAt(worldIn(1), { x: 8, y: 2 })).toBeNull();
    expect(openBedAt(worldIn(1), null)).toBeNull();
  });
});

describe('the map around a lava bed', () => {
  it('has a road and a narrower side track', () => {
    const road = dirtRoad(level.map);
    for (const [x, y] of [
      [4.5, 4],
      [4.5, 7],
      [2, 5.5],
      [7, 5.5],
    ] as const)
      expect(road.edge(x, y)).toBeLessThan(-0.15);
    expect(road.edge(4.5, 5.5)).toBeGreaterThan(0.5);
  });

  it('outlines the tiles of the bed once towers can stand on them', () => {
    const tilesIn = (wave: number) => {
      const world = worldIn(wave);
      return createGrid(level.map, [], 0, (tile) => isOnOpenBed(world, tile)).count;
    };
    // Ten of its twelve tiles are beside the road.
    expect(tilesIn(4)).toBe(tilesIn(3) + 10);
  });
});
