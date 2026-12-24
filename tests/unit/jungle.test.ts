import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { valley } from '../../src/data/maps';
import {
  clearHeight,
  isClear,
  plantJungle,
  playableArea,
  roadsOut,
  type TreeKind,
  villageArea,
} from '../../src/render/themes/jungle/jungleLayout';
import { treeShape } from '../../src/render/themes/jungle/trees';

const treeKinds: readonly TreeKind[] = ['kapok', 'golden', 'blossom', 'tall', 'palm', 'treeFern'];

describe.each(levels)('jungle around $name', ({ map, approach }) => {
  const { width, height } = map;
  const plants = plantJungle(map);

  it('is the same every time for one map, and different for another', () => {
    expect(plantJungle(map)).toEqual(plants);
    expect(plantJungle({ ...map, id: 'other' })).not.toEqual(plants);
  });

  it('never covers a playable tile or the village', () => {
    expect(plants.filter((plant) => !isClear(map, plant))).toEqual([]);
  });

  it('surrounds the map with trees, except at the village', () => {
    const tall = plants.filter((plant) => plant.height > 1.5);
    const village = villageArea(map);
    const near = (x: number, z: number) =>
      (x > village.left && x < village.right && z > village.top && z < village.bottom) ||
      tall.some((plant) => Math.hypot(plant.x - x, plant.z - z) < 4);
    for (let x = 0; x < width; x++) {
      expect(near(x, -3)).toBe(true);
      expect(near(x, height + 3)).toBe(true);
    }
    for (let z = 0; z < height; z++) {
      expect(near(-3, z)).toBe(true);
      expect(near(width + 3, z)).toBe(true);
    }
  });

  it('has every kind of tree', () => {
    const kinds = new Set<string>(plants.map(({ kind }) => kind));
    expect(treeKinds.filter((kind) => !kinds.has(kind))).toEqual([]);
  });

  it('hides where dinos appear under a crown', () => {
    const [start, next] = map.path;
    if (!start || !next) throw new Error('There is no path');
    const x = start.x + Math.sign(start.x - next.x) * approach;
    const z = start.y + Math.sign(start.y - next.y) * approach;
    // Something 1 high hides what is one tile further back in both directions, and crowns start halfway up.
    const hides = plants.filter(({ height, radius, ...at }) =>
      [0.6, 0.7, 0.8].some(
        (share) =>
          Math.hypot(at.x - x - height * share, at.z - z - height * share) < radius * 0.7 &&
          height > 1.5,
      ),
    );
    expect(hides).not.toEqual([]);
  });

  it('keeps the road free', () => {
    for (const { x, y } of roadsOut(map)) {
      const closest = Math.min(...plants.map((plant) => Math.hypot(plant.x - x, plant.z - y)));
      expect(closest).toBeGreaterThan(0.6);
    }
  });
});

describe.each(treeKinds)('a tree of the kind %s', (kind) => {
  const shapes = [0, 0.4, 0.8].map((choice) => treeShape(kind, choice));

  it('stays inside the space that the layout keeps for it', () => {
    for (const { positions } of shapes) {
      expect(positions.length).toBeGreaterThan(0);
      for (let i = 0; i < positions.length; i += 3) {
        const [x = 0, y = 0, z = 0] = positions.slice(i, i + 3);
        expect(y <= 1.000001 && Math.hypot(x, z) <= 1.000001).toBe(true);
      }
    }
  });

  it('comes in different shapes, which are the same every time', () => {
    const [first, second, third] = shapes.map(({ positions }) => positions.join());
    expect(new Set([first, second, third]).size).toBe(3);
    expect(treeShape(kind, 0.1)).toBe(shapes[0]);
  });
});

describe('clearHeight', () => {
  const { width, height } = valley;

  it('limits things in front of the map by their distance, and nothing behind it', () => {
    expect(clearHeight(playableArea(valley), width + 1.5, 4)).toBe(2);
    expect(clearHeight(playableArea(valley), 5, height + 2.5)).toBe(3);
    expect(clearHeight(playableArea(valley), 5, 4)).toBe(0);
    expect(clearHeight(playableArea(valley), -3, 4)).toBe(Number.POSITIVE_INFINITY);
    expect(clearHeight(playableArea(valley), 5, -3)).toBe(Number.POSITIVE_INFINITY);
    // Past the right-hand corner of the screen, where the view behind it misses the map.
    expect(clearHeight(playableArea(valley), width + 10, 2)).toBe(Number.POSITIVE_INFINITY);
  });
});
