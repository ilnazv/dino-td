import { Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { obstacles as allObjects } from '../../src/data/obstacles';
import { createJungleObstacle } from '../../src/render/themes/jungle/obstacles';
import { obstacleAt, tilesOf } from '../../src/sim/obstacles';
import { pathTiles, tileKey } from '../../src/sim/path';
import type { MapDef, Vec2 } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld } from '../../src/sim/world';

const allTiles = ({ width, height }: MapDef): Vec2[] =>
  Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width) }));

describe('objects', () => {
  const world = createWorld(valleyLevel, 1);

  it.each(valleyLevel.map.obstacles ?? [])(
    'block building on all their tiles: $def.name',
    (one) => {
      expect(tilesOf(one)).toHaveLength(one.def.width * one.def.depth);
      for (const tile of tilesOf(one)) {
        expect(obstacleAt(valleyLevel.map, tile)).toBe(one);
        expect(canBuild(world, 'spear', tile)).toBe(false);
        applyCommand(world, { type: 'buildTower', tower: 'spear', tile });
      }
      expect(world).toMatchObject({ money: valleyLevel.startingMoney, towers: [] });
    },
  );

  it('leave every other tile beside the path free', () => {
    const taken = new Set((valleyLevel.map.obstacles ?? []).flatMap(tilesOf).map(tileKey));
    for (const tile of allTiles(valleyLevel.map)) {
      const free = !taken.has(tileKey(tile)) && !world.pathTiles.has(tileKey(tile));
      expect(canBuild(world, 'spear', tile)).toBe(free);
    }
  });
});

it.each(allObjects)('$name looks smaller in every step of clearing it', ({ id, width, depth }) => {
  const steps = 4 * width * depth;
  const looks = Array.from({ length: steps }, (_, i) => {
    const mesh = createJungleObstacle(id, 1 - i / steps);
    const corners = mesh?.geometry.getAttribute('position').array ?? [];
    expect(corners.length).toBeGreaterThan(0);
    expect([...corners].every(Number.isFinite)).toBe(true);
    return [...corners].join();
  });
  expect(new Set(looks).size).toBe(steps);
});

describe.each(levels)('the objects of $name', ({ map }) => {
  const { obstacles = [] } = map;

  it('stand on the map, beside the path and apart from each other', () => {
    const onMap = new Set(allTiles(map).map(tileKey));
    const onPath = pathTiles(map.path);
    const tiles = obstacles.flatMap(tilesOf).map(tileKey);
    expect(new Set(tiles).size).toBe(tiles.length);
    expect(tiles.filter((tile) => !onMap.has(tile) || onPath.has(tile))).toEqual([]);
  });

  it('cover almost a fifth of the free tiles', () => {
    const free = map.width * map.height - pathTiles(map.path).size;
    const share = obstacles.flatMap(tilesOf).length / free;
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.2);
  });

  it('hide no more than a quarter of any other tile from the camera', () => {
    const models = obstacles.flatMap(({ def, tile }) => {
      const model = createJungleObstacle(def.id);
      model?.position.set(tile.x + (def.width - 1) / 2, 0, tile.y + (def.depth - 1) / 2);
      model?.updateMatrixWorld();
      return model ?? [];
    });
    expect(models).toHaveLength(obstacles.length);
    const toCamera = new Vector3(1, 1, 1).normalize();
    const spots = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];
    const hidden = allTiles(map).filter((tile) => {
      if (obstacleAt(map, tile)) return false;
      const covered = spots.flatMap((x) =>
        spots.filter((z) => {
          const ground = new Vector3(tile.x + x, 0.01, tile.y + z);
          return new Raycaster(ground, toCamera).intersectObjects(models).length > 0;
        }),
      );
      return covered.length > spots.length ** 2 / 4;
    });
    expect(hidden).toEqual([]);
  });
});
