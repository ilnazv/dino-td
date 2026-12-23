import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { createGrid } from '../../src/render/grid';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';
import { pathLength, pathTiles, pointAt } from '../../src/sim/path';

describe.each(levels)('the ground of $name', ({ map }) => {
  const road = dirtRoad(map);

  it('has the road under every step a dino takes', () => {
    for (let distance = -0.5; distance <= pathLength(map.path); distance += 0.05) {
      const { x, y } = pointAt(map.path, distance);
      expect(road.edge(x, y)).toBeLessThan(-0.1);
    }
  });

  it('has grass in the middle of every tile beside the path', () => {
    const onPath = pathTiles(map.path);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (!onPath.has(`${x},${y}`)) expect(road.edge(x, y)).toBeGreaterThan(0.2);
      }
    }
  });

  it('shows a grid of the tiles beside the path', () => {
    expect(createGrid(map).count).toBe(map.width * map.height - pathTiles(map.path).size);
  });
});

it('is painted the same every time', () => {
  const colors = () => {
    const road = dirtRoad(valleyLevel.map);
    return Array.from({ length: 200 }, (_, i) => groundColor(road, (i % 14) + 0.3, i / 25));
  };
  expect(colors()).toEqual(colors());
});
