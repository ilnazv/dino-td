import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { redEarthLevel } from '../../src/data/highlands';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { plainTheme, themeLook } from '../../src/render/themes';
import { goldenEdge, theHighlands } from '../../src/render/themes/highlands/land';
import { highlandPlants } from '../../src/render/themes/highlands/plants';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import type { PlantKind } from '../../src/render/themes/jungle/flora';
import { Foliage } from '../../src/render/themes/jungle/foliage';
import { isClear, plantJungle, roadsOut } from '../../src/render/themes/jungle/jungleLayout';
import { theJungle, theMeadow } from '../../src/render/themes/jungle/land';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';
import { plantShape } from '../../src/render/themes/jungle/plants';
import { sightsAround } from '../../src/render/themes/jungle/sights';
import { tilesFromRiver } from '../../src/sim/river';

const maps = [redEarthLevel, ...riverLevels].map(({ map }) => ({ name: map.id, map }));

describe.each(['highlands', 'golden-edge'])('the theme %s', (theme) => {
  it('exists, with interface colours', () => {
    expect(themeLook(theme)).not.toBe(plainTheme);
    expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${theme}"]`);
  });
});

describe.each(maps)('the highlands around $name', ({ map }) => {
  const sights = sightsAround(map, theHighlands);
  const plants = plantJungle(map, theHighlands, sights);

  it('have cliffs and something worth seeing, the same every time', () => {
    expect(sights.filter(({ height }) => height > 1).length).toBeGreaterThan(8);
    expect(sights.filter(({ shown }) => shown).length).toBeGreaterThan(0);
    const places = (all: typeof sights) => all.map(({ x, z, height }) => [x, z, height]);
    expect(places(sightsAround(map, theHighlands))).toEqual(places(sights));
  });

  it('never hide a playable tile, the village, the road or the creek behind a sight', () => {
    for (const sight of sights) {
      expect(isClear(map, sight)).toBe(true);
      for (const plant of sight.plants ?? [])
        expect(isClear(map, { ...plant, height: (plant.y ?? 0) + plant.height })).toBe(true);
      expect(tilesFromRiver(map, { x: sight.x, y: sight.z })).toBeGreaterThan(sight.radius * 0.8);
      for (const { x, y } of roadsOut(map))
        expect(Math.hypot(x - sight.x, y - sight.z)).toBeGreaterThan(sight.radius);
    }
  });

  it('have umbrella trees and dry grass that hide nothing and stand in no sight', () => {
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
    const kinds = new Set(plants.map(({ kind }) => kind));
    for (const kind of Object.keys(highlandPlants)) expect(kinds).toContain(kind);
    expect(kinds).not.toContain('kapok');
    for (const { x, z, radius } of sights)
      expect(plants.filter((plant) => Math.hypot(plant.x - x, plant.z - z) < radius)).toEqual([]);
  });
});

it('shows two hot springs and the bones of a giant around the test level', () => {
  const shown = sightsAround(redEarthLevel.map, theHighlands).filter((sight) => sight.shown);
  expect(shown).toHaveLength(3);
});

it('puts no sights in the jungle or along the river', () => {
  for (const { map } of [...levels, ...riverLevels]) {
    expect(sightsAround(map, theJungle)).toEqual([]);
    expect(sightsAround(map, theMeadow)).toEqual([]);
  }
});

it('is green where the road comes from and golden at its end, at the edge of the highlands', () => {
  const { map } = redEarthLevel;
  const [road, country] = [dirtRoad(map), goldenEdge(map)];
  const redness = (x: number, y: number) => {
    const [red, green] = groundColor(road, x, y, 0, country);
    return red - green;
  };
  expect(redness(0, 9)).toBeLessThan(0);
  expect(redness(15, 1)).toBeGreaterThan(20);
  const golden = sightsAround(map, country).filter(({ height }) => height > 1);
  expect(golden.length).toBeGreaterThan(3);
  for (const { x, z } of golden) expect(country.share(x, z)).toBeGreaterThan(0.7);
});

it.each(Object.keys(highlandPlants) as PlantKind[])('grows a %s in three shapes', (kind) => {
  const shapes = [0, 0.4, 0.8].map((choice) => plantShape(kind, choice).positions.join());
  expect(new Set(shapes).size).toBe(3);
});

it('builds every sight', () => {
  for (const { build } of sightsAround(redEarthLevel.map, theHighlands)) {
    const shape = new Foliage();
    build(shape);
    expect(shape.bake(1, false, false).positions.length).toBeGreaterThan(100);
  }
});
