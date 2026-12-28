import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { valley } from '../../src/data/maps';
import type { PlantKind } from '../../src/render/themes/jungle/flora';
import {
  clearHeight,
  isClear,
  plantJungle,
  playableArea,
  roadsOut,
  villageArea,
} from '../../src/render/themes/jungle/jungleLayout';
import { plantShape } from '../../src/render/themes/jungle/plants';

const treeKinds: readonly PlantKind[] = ['kapok', 'golden', 'blossom', 'tall', 'palm', 'treeFern'];
const kinds: readonly PlantKind[] = [
  ...treeKinds,
  'bigLeaf',
  'shrub',
  'fern',
  'flowers',
  'mossyRock',
  'fallenLog',
  'mushrooms',
  'totem',
];
/** These grow only along the Great River. */
const riverKinds: readonly PlantKind[] = ['broad', 'reeds', 'horsetail', 'cycad'];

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
      tall.some((plant) => Math.hypot(plant.x - x, plant.z - z) < 4.5);
    for (let x = 0; x < width; x++) {
      expect(near(x, -3)).toBe(true);
      expect(near(x, height + 3)).toBe(true);
    }
    for (let z = 0; z < height; z++) {
      expect(near(-3, z)).toBe(true);
      expect(near(width + 3, z)).toBe(true);
    }
  });

  it('has every kind of plant', () => {
    const planted = new Set(plants.map(({ kind }) => kind));
    expect(kinds.filter((kind) => !planted.has(kind))).toEqual([]);
    expect(riverKinds.filter((kind) => planted.has(kind))).toEqual([]);
  });

  it('shows two totems behind the map that no tree covers', () => {
    const totems = plants.filter(({ kind }) => kind === 'totem');
    expect(totems).toHaveLength(2);
    for (const totem of totems) {
      expect(totem.x < -0.5 || totem.z < -0.5).toBe(true);
      const covering = plants.filter(({ kind, x, z, height, radius }) => {
        const ahead = (x - totem.x + z - totem.z) / 2;
        const aside = Math.abs(x - totem.x - (z - totem.z)) / Math.SQRT2;
        return kind !== 'totem' && ahead > 0 && ahead < height && aside < radius;
      });
      expect(covering).toEqual([]);
    }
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

describe.each([...kinds, ...riverKinds])('a plant of the kind %s', (kind) => {
  const shapes = [0, 0.4, 0.8].map((choice) => plantShape(kind, choice));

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
    expect(plantShape(kind, 0.1)).toBe(shapes[0]);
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
