import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ashLevels,
  burntPinesLevel,
  cinderFieldLevel,
  firstLavaLevel,
} from '../../src/data/ashlands';
import { riverLevels } from '../../src/data/river';
import { plainTheme, themeLook } from '../../src/render/themes';
import {
  ashLand,
  blackSnow,
  theAshlands,
  theBurntPines,
} from '../../src/render/themes/ashlands/land';
import { ashPlants } from '../../src/render/themes/ashlands/plants';
import type { PlantKind } from '../../src/render/themes/jungle/flora';
import { Foliage } from '../../src/render/themes/jungle/foliage';
import { isClear, plantJungle, roadsOut } from '../../src/render/themes/jungle/jungleLayout';
import { theJungle, theMeadow, withCracks } from '../../src/render/themes/jungle/land';
import { plantShape } from '../../src/render/themes/jungle/plants';
import { sightsAround } from '../../src/render/themes/jungle/sights';
import { passLand } from '../../src/render/themes/pass/land';

const maps = [cinderFieldLevel, burntPinesLevel, firstLavaLevel, ...riverLevels].map(({ map }) => ({
  name: map.id,
  map,
}));

it('has a theme with interface colours', () => {
  expect(themeLook('ashlands')).not.toBe(plainTheme);
  expect(readFileSync('src/ui/themes.css', 'utf8')).toContain('[data-theme="ashlands"]');
});

describe.each(maps)('the Ashlands around $name', ({ map }) => {
  const sights = sightsAround(map, theAshlands);
  const plants = plantJungle(map, theAshlands, sights);

  it('have cliffs, and nothing big hides a playable tile, the village or the road', () => {
    expect(sights.filter(({ height }) => height > 1).length).toBeGreaterThan(8);
    for (const sight of sights) {
      expect(isClear(map, sight)).toBe(true);
      for (const { x, y } of roadsOut(map))
        expect(Math.hypot(x - sight.x, y - sight.z)).toBeGreaterThan(sight.radius);
    }
  });

  it('have burnt trees and basalt that hide nothing, and nothing green', () => {
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
    const kinds = new Set(plants.map(({ kind }) => kind));
    for (const kind of Object.keys(ashPlants)) expect(kinds).toContain(kind);
    for (const kind of ['kapok', 'shrub', 'conifer', 'dryGrass'] as const)
      expect(kinds).not.toContain(kind);
    for (const { x, z, radius } of sights)
      expect(plants.filter((plant) => Math.hypot(plant.x - x, plant.z - z) < radius)).toEqual([]);
  });
});

it('begins at Black Snow, where the snow of the pass ends and the ash begins', () => {
  const [level] = ashLevels;
  if (!level) throw new Error('It has no level');
  expect(level.id).toBe('black-snow');
  expect(themeLook(level.theme)).not.toBe(plainTheme);
  expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${level.theme}"]`);
  const { share, from, to } = blackSnow(level.map);
  expect([from, to]).toEqual([passLand, ashLand]);
  const [start, end] = [level.map.path[0], level.map.path.at(-1)];
  expect(start && share(start.x, start.y)).toBe(0);
  expect(end && share(end.x, end.y)).toBe(1);
});

it('has a burnt forest for Burnt Pines, with more trees than elsewhere and no basalt', () => {
  const { map } = burntPinesLevel;
  const kinds = [theAshlands, theBurntPines].map((country) =>
    plantJungle(map, country, sightsAround(map, country)).map(({ kind }) => kind),
  );
  const trees = kinds.map((all) =>
    all.filter((kind) => kind === 'burntTree' || kind === 'ashPine'),
  );
  expect(trees[1]?.length).toBeGreaterThan(1.2 * (trees[0]?.length ?? 0));
  expect(kinds[1]).not.toContain('basalt');
  expect(themeLook(burntPinesLevel.theme)).not.toBe(plainTheme);
});

it('has a stream of lava without gaps beside the test level', () => {
  const pieces = sightsAround(cinderFieldLevel.map, theAshlands).filter(
    ({ shown, height }) => shown && height < 0.15,
  );
  expect(pieces.length).toBeGreaterThan(15);
  pieces.slice(1).forEach(({ x, z }, i) => {
    const before = pieces[i];
    expect(Math.hypot(x - (before?.x ?? 0), z - (before?.z ?? 0))).toBeLessThan(2.4);
  });
});

it('has cracks in the ground that glow more off the map, and other lands have none', () => {
  const grey = [128, 110, 106] as const;
  const spots = Array.from({ length: 4000 }, (_, i) => [(i % 80) / 4, Math.floor(i / 80) / 4]);
  const reddest = (country: typeof theAshlands, wild: number) =>
    Math.max(
      ...spots.map(([x = 0, y = 0]) => {
        const [red, , blue] = withCracks(grey, country, 1, wild, x, y);
        return red - blue;
      }),
    );
  expect(reddest(theAshlands, 1)).toBeGreaterThan(150);
  expect(reddest(theAshlands, 0)).toBeLessThan(80);
  for (const country of [theJungle, theMeadow]) expect(reddest(country, 1)).toBe(22);
});

it.each(Object.keys(ashPlants) as PlantKind[])('grows a %s in three shapes', (kind) => {
  const shapes = [0, 0.4, 0.8].map((choice) => plantShape(kind, choice).positions.join());
  expect(new Set(shapes).size).toBe(3);
});

it('builds every sight', () => {
  for (const { build } of sightsAround(cinderFieldLevel.map, theAshlands)) {
    const shape = new Foliage();
    build(shape);
    expect(shape.bake(1, false, false).positions.length).toBeGreaterThan(100);
  }
});
