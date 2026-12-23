import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { createGrid } from '../../src/render/grid';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { besideRoad, EXIT_WALK, exitOf } from '../../src/render/themes/jungle/jungleLayout';
import { groundColor } from '../../src/render/themes/jungle/paintedGround';
import { createUndergrowth } from '../../src/render/themes/jungle/smallThings';
import { tilesOf } from '../../src/sim/obstacles';
import { pathLength, pathTiles, pointAt } from '../../src/sim/path';

describe.each(levels)('the ground of $name', ({ map }) => {
  const road = dirtRoad(map);

  it('has the road under every step a dino takes', () => {
    for (let distance = -0.5; distance <= pathLength(map.path); distance += 0.05) {
      const { x, y } = pointAt(map.path, distance);
      expect(road.edge(x, y)).toBeLessThan(-0.1);
    }
  });

  it('has the road go on through the village, up to where dinos disappear', () => {
    for (let ahead = 0; ahead <= EXIT_WALK; ahead += 0.1) {
      const { x, y } = besideRoad(exitOf(map), ahead, 0);
      expect(road.edge(x, y)).toBeLessThan(-0.1);
    }
  });

  it('has undergrowth around it, but not on the map or the road', () => {
    // Its longest leaves reach this far.
    const reach = 0.45;
    const misplaced: number[][] = [];
    let corners = 0;
    for (const mesh of createUndergrowth(map, road).children as Mesh[]) {
      const position = mesh.geometry.getAttribute('position');
      corners += position.count;
      for (let i = 0; i < position.count; i++) {
        const [x, z] = [position.getX(i), position.getZ(i)];
        const inside = Math.min(x + 0.5, z + 0.5, map.width - 0.5 - x, map.height - 0.5 - z);
        if (inside >= reach || road.edge(x, z) <= 0.15 - reach) misplaced.push([x, z]);
      }
    }
    expect(misplaced).toEqual([]);
    expect(corners).toBeGreaterThan(1000);
  });

  it('has grass in the middle of every tile beside the path', () => {
    const onPath = pathTiles(map.path);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (!onPath.has(`${x},${y}`)) expect(road.edge(x, y)).toBeGreaterThan(0.2);
      }
    }
  });

  it('shows a grid of the tiles that are not on the path or under an object', () => {
    const blocked = (map.obstacles ?? []).flatMap(tilesOf).length;
    const free = map.width * map.height - pathTiles(map.path).size - blocked;
    expect(createGrid(map).count).toBe(free);
  });
});

it('is painted the same every time', () => {
  const colors = () => {
    const road = dirtRoad(valleyLevel.map);
    return Array.from({ length: 200 }, (_, i) => groundColor(road, (i % 14) + 0.3, i / 25));
  };
  expect(colors()).toEqual(colors());
});
