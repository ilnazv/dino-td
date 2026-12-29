import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rankTiles } from '../../scripts/balance/tiles';
import { craterRimLevel, hollowLevels, mossBedLevel } from '../../src/data/hollow';
import { riverLevels } from '../../src/data/river';
import { spearThrower } from '../../src/data/towers';
import { plainTheme, themeLook } from '../../src/render/themes';
import { ashLand } from '../../src/render/themes/ashlands/land';
import { craterRim, hollowLand, theHollow } from '../../src/render/themes/hollow/land';
import { hollowPlants } from '../../src/render/themes/hollow/plants';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import type { PlantKind } from '../../src/render/themes/jungle/flora';
import { Foliage } from '../../src/render/themes/jungle/foliage';
import { isClear, plantJungle, roadsOut } from '../../src/render/themes/jungle/jungleLayout';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';
import { plantShape } from '../../src/render/themes/jungle/plants';
import { sightsAround } from '../../src/render/themes/jungle/sights';
import { lightOf } from '../../src/render/themes/worldPlants';
import { isLit } from '../../src/sim/light';
import { pathLength, pointAt } from '../../src/sim/path';
import { createWorld, isFree } from '../../src/sim/world';

const maps = [mossBedLevel, craterRimLevel, ...hollowLevels, ...riverLevels].map(({ map }) => ({
  name: map.id,
  map,
}));

it.each(['hollow', 'crater-rim'])('has the theme %s with interface colours', (theme) => {
  expect(themeLook(theme)).not.toBe(plainTheme);
  expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${theme}"]`);
});

describe.each(maps)('the Hollow around $name', ({ map }) => {
  const sights = sightsAround(map, theHollow);
  const plants = plantJungle(map, theHollow, sights);

  it('has cliffs, and nothing big hides a playable tile, the village or the road', () => {
    expect(sights.filter(({ height }) => height > 1).length).toBeGreaterThan(8);
    for (const sight of sights) {
      expect(isClear(map, sight)).toBe(true);
      for (const { x, y } of roadsOut(map))
        expect(Math.hypot(x - sight.x, y - sight.z)).toBeGreaterThan(sight.radius);
    }
  });

  it('has everything that glows, which hides nothing, and nothing green', () => {
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
    const kinds = new Set(plants.map(({ kind }) => kind));
    for (const kind of Object.keys(hollowPlants)) expect(kinds).toContain(kind);
    for (const kind of ['kapok', 'fern', 'shrub'] as const) expect(kinds).not.toContain(kind);
  });
});

it('shows two great crystals and the bones of a giant around the test level', () => {
  const shown = sightsAround(mossBedLevel.map, theHollow).filter((sight) => sight.shown);
  expect(shown).toHaveLength(3);
  expect(shown.flatMap(({ plants = [] }) => plants.map(({ kind }) => kind))).toEqual([
    'crystal',
    'crystal',
  ]);
});

it('is ashes where the road comes from and blue moss at its end, on the rim of the crater', () => {
  const { map } = craterRimLevel;
  const [road, country] = [dirtRoad(map), craterRim(map)];
  const blueness = (x: number, y: number) => {
    const [red, , blue] = groundColor(road, x, y, 0, country);
    return blue - red;
  };
  expect(blueness(0, 9)).toBeLessThan(10);
  expect(blueness(15, 1)).toBeGreaterThan(40);
});

it('has no lava in the moss, only in the ashes', () => {
  const { map } = craterRimLevel;
  const country = craterRim(map);
  const lava = sightsAround(map, country).filter(({ shown, height }) => shown && height < 0.15);
  expect(lava.length).toBeGreaterThan(0);
  for (const { x, z } of lava) expect(country.share(x, z)).toBeLessThan(0.3);
});

it('begins at The Way Down, from the ashes into the moss, with the four travellers and no dark', () => {
  const [level] = hollowLevels;
  if (!level) throw new Error('It has no level');
  expect([level.id, level.theme]).toEqual(['the-way-down', 'crater-rim']);
  expect(level.map.dark).toBeUndefined();
  const dinos = new Set(level.waves.flat().map(({ enemy }) => enemy.id));
  const travellers = ['ankylosaurus', 'dimetrodon', 'kentrosaurus', 'pachyrhinosaurus'];
  expect([...dinos].toSorted()).toEqual(travellers);
  const { share, from, to } = craterRim(level.map);
  expect([from, to]).toEqual([ashLand, hollowLand]);
  const [start, end] = [level.map.path[0], level.map.path.at(-1)];
  expect(start && share(start.x, start.y)).toBe(0);
  expect(end && share(end.x, end.y)).toBe(1);
});

it('goes on past the last lava in Last Embers, where only the end of the road is dark', () => {
  const level = hollowLevels.find(({ id }) => id === 'last-embers');
  if (!level) throw new Error('Last Embers is missing');
  const { path, dark } = level.map;
  const world = createWorld(level, 1);
  const length = pathLength(path);
  const firstDark = Array.from({ length: Math.floor(length * 10) }, (_, i) => i / 10).findIndex(
    (distance) => !isLit(world, pointAt(path, distance)),
  );
  // About a quarter of the road, and all of it at the end.
  expect(firstDark / 10 / length).toBeGreaterThan(0.65);
  expect(firstDark / 10 / length).toBeLessThan(0.8);
  for (let distance = firstDark / 10; distance <= length; distance += 0.1)
    expect(isLit(world, pointAt(path, distance))).toBe(false);
  const lava = dark?.lights.filter(({ kind }) => kind === 'lava') ?? [];
  expect(lava.length).toBeGreaterThan(1);
});

describe('Glow Moss', () => {
  const level = hollowLevels.find(({ id }) => id === 'glow-moss');
  if (!level) throw new Error('Glow Moss is missing');
  const { path, dark } = level.map;

  it('has crystals that light two bends of its road, and nothing else that does', () => {
    const world = createWorld(level, 1);
    expect(dark?.lights.map(({ kind }) => kind)).toEqual(['crystal', 'crystal']);
    expect(path.slice(1, -1).map((bend) => isLit(world, bend))).toEqual([false, true, true, false]);
    const length = pathLength(path);
    const lit = Array.from({ length: Math.floor(length * 10) }, (_, i) =>
      isLit(world, pointAt(path, i / 10)),
    ).filter(Boolean);
    expect(lit.length / 10 / length).toBeGreaterThan(0.25);
    expect(lit.length / 10 / length).toBeLessThan(0.5);
  });

  it('has room on both sides of the lit bends, and hardly any beside the dark road', () => {
    const world = createWorld(level, 1);
    const free = { lit: 0, dark: 0 };
    for (let x = 0; x < level.map.width; x++)
      for (let y = 0; y < level.map.height; y++) {
        const near = path.some((to, i) => {
          const from = path[i - 1] ?? to;
          const dx = x - Math.min(Math.max(x, Math.min(from.x, to.x)), Math.max(from.x, to.x));
          const dy = y - Math.min(Math.max(y, Math.min(from.y, to.y)), Math.max(from.y, to.y));
          return Math.hypot(dx, dy) < 1.5;
        });
        if (near && isFree(world, { x, y })) free[isLit(world, { x, y }) ? 'lit' : 'dark']++;
      }
    expect(free.lit).toBeGreaterThanOrEqual(8);
    expect(free.dark).toBeLessThan(14);
  });

  it('lets a plan keep to the places that the crystals serve, or away from them', () => {
    const world = createWorld(level, 1);
    const tiles = (light?: 'lit' | 'dark') => rankTiles(world, spearThrower, { light }).length;
    expect(tiles('lit')).toBeGreaterThan(10);
    expect(tiles('dark')).toBeGreaterThan(0);
    expect(tiles('lit') + tiles('dark')).toBe(tiles());
  });
});

it.each(Object.keys(hollowPlants) as PlantKind[])('grows a %s in three shapes', (kind) => {
  const shapes = [0, 0.4, 0.8].map((choice) => plantShape(kind, choice).positions.join());
  expect(new Set(shapes).size).toBe(3);
});

it('draws what glows in more of its own colour, and leaves other plants as they were', () => {
  const paint = (glow?: number) => {
    const plant = new Foliage();
    hollowPlants.crystal.grow(plant, 1);
    return plant.bake(0.9, false, true, glow).colors;
  };
  expect(paint(0)).toEqual(paint());
  expect(paint(0.5)).not.toEqual(paint());
  expect(lightOf('glowcap')).toBeDefined();
  for (const kind of ['kapok', 'umbrella', 'nightTree']) expect(lightOf(kind)).toBeUndefined();
});
