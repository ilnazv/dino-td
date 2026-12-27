import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { riverLevels } from '../../src/data/river';
import { plainTheme, themeLook } from '../../src/render/themes';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import {
  isClear,
  type Plant,
  plantJungle,
  tilesOutside,
} from '../../src/render/themes/jungle/jungleLayout';
import { allMeadow, forestEdge, noMeadow } from '../../src/render/themes/jungle/land';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';

const isTree = ({ height, kind }: Plant) => height > 1.5 && kind !== 'totem';

describe.each(riverLevels)('the land around $name', ({ map, theme }) => {
  it('has a theme with interface colours', () => {
    expect(themeLook(theme)).not.toBe(plainTheme);
    expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${theme}"]`);
  });

  it.each([
    ['the meadow', allMeadow],
    ['the edge of the forest', forestEdge(map)],
  ])('never hides a playable tile or the village in %s', (_, meadow) => {
    const plants = plantJungle(map, meadow);
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
    expect(plants.filter(({ kind }) => kind === 'reeds').length).toBeGreaterThan(5);
    expect(plantJungle(map, meadow)).toEqual(plants);
  });

  it('has fewer trees near the map in the meadow than in the jungle', () => {
    const near = (plants: Plant[]) =>
      plants.filter((plant) => isTree(plant) && tilesOutside(map, plant.x, plant.z) < 8).length;
    expect(near(plantJungle(map, allMeadow))).toBeLessThan(0.7 * near(plantJungle(map)));
  });

  it('goes from forest at the start of the road to meadow at its end', () => {
    const [meadow, start, end] = [forestEdge(map), map.path[0], map.path.at(-1)];
    if (!start || !end) throw new Error('There is no path');
    expect(meadow(start.x, start.y)).toBe(0);
    expect(meadow(end.x, end.y)).toBe(1);
  });
});

it('is sunnier in the meadow than in the jungle', () => {
  const [level] = riverLevels;
  if (!level) throw new Error('There is no level');
  const road = dirtRoad(level.map);
  const sum = (meadow: number, wild: number) => {
    let light = 0;
    for (let x = 0; x < 15; x += 0.5)
      for (let y = 0; y < 9; y += 0.5)
        light += groundColor(road, x, y, wild, meadow).reduce((all, part) => all + part);
    return light;
  };
  for (const wild of [0, 1]) expect(sum(1, wild)).toBeGreaterThan(1.08 * sum(0, wild));
  expect(noMeadow(1, 1)).toBe(0);
});
