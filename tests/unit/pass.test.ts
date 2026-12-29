import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { firstSnowLevel, passLevels } from '../../src/data/pass';
import { plainTheme, themeLook } from '../../src/render/themes';
import { highlandLand } from '../../src/render/themes/highlands/land';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import type { PlantKind } from '../../src/render/themes/jungle/flora';
import { Foliage } from '../../src/render/themes/jungle/foliage';
import { isClear, plantJungle } from '../../src/render/themes/jungle/jungleLayout';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';
import { plantShape } from '../../src/render/themes/jungle/plants';
import { sightsAround } from '../../src/render/themes/jungle/sights';
import { passLand, snowLine, thePass } from '../../src/render/themes/pass/land';
import { passPlants } from '../../src/render/themes/pass/plants';
import { pathTiles } from '../../src/sim/path';
import { tilesFromRiver } from '../../src/sim/river';

const { map } = firstSnowLevel;
const sights = sightsAround(map, thePass);
const plants = plantJungle(map, thePass, sights);

describe('the Frozen Pass', () => {
  it('has a theme with interface colours', () => {
    expect(themeLook('pass')).not.toBe(plainTheme);
    expect(readFileSync('src/ui/themes.css', 'utf8')).toContain('[data-theme="pass"]');
  });

  it('has cliffs and three hot springs, which hide nothing of the level', () => {
    expect(sights.filter(({ height }) => height > 1).length).toBeGreaterThan(8);
    expect(sights.filter(({ shown }) => shown)).toHaveLength(3);
    for (const sight of sights) expect(isClear(map, sight)).toBe(true);
    for (const { build } of sights) {
      const shape = new Foliage();
      build(shape);
      expect(shape.bake(1, false, false).positions.length).toBeGreaterThan(100);
    }
  });

  it('grows only what belongs in the snow, and hides nothing with it', () => {
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
    const kinds = new Set(plants.map(({ kind }) => kind));
    for (const kind of Object.keys(passPlants)) expect(kinds).toContain(kind);
    for (const kind of ['kapok', 'umbrella', 'flowers', 'fern']) expect(kinds).not.toContain(kind);
  });

  it('begins at Snow Line, where the red cliffs of the highlands end and the snow begins', () => {
    const [level] = passLevels;
    if (!level) throw new Error('It has no level');
    expect(themeLook(level.theme)).not.toBe(plainTheme);
    expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${level.theme}"]`);
    expect(level.map.cold).toBeUndefined();
    const { share, from, to } = snowLine(level.map);
    expect([from, to]).toEqual([highlandLand, passLand]);
    const [start, end] = [level.map.path[0], level.map.path.at(-1)];
    expect(start && share(start.x, start.y)).toBe(0);
    expect(end && share(end.x, end.y)).toBe(1);
  });

  it.each(Object.keys(passPlants) as PlantKind[])('grows a %s in three shapes', (kind) => {
    const shapes = [0, 0.4, 0.8].map((choice) => plantShape(kind, choice).positions.join());
    expect(new Set(shapes).size).toBe(3);
  });

  it('has a road that is much darker than the snow, so that dinos stand out on it', () => {
    const road = dirtRoad(map);
    const light = (x: number, y: number) =>
      groundColor(road, x, y, 0, thePass).reduce((sum, part) => sum + part, 0) / 3;
    const average = (all: number[]) => all.reduce((sum, one) => sum + one, 0) / all.length;
    const spots = Array.from({ length: map.width * map.height }, (_, i) => ({
      x: i % map.width,
      y: Math.floor(i / map.width),
    }));
    const snow = spots.filter(({ x, y }) => road.edge(x, y) > 0.3).map(({ x, y }) => light(x, y));
    const onRoad = spots.filter(({ x, y }) => road.edge(x, y) < -0.2);
    expect(average(onRoad.map(({ x, y }) => light(x, y)))).toBeLessThan(average(snow) - 40);
  });

  it('has a stream that the road of its test level never crosses', () => {
    for (const key of pathTiles(map.path)) {
      const [x = 0, y = 0] = key.split(',').map(Number);
      expect(tilesFromRiver(map, { x, y })).toBeGreaterThan(0);
    }
  });
});
