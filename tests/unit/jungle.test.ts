import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { valley } from '../../src/data/maps';
import {
  clearHeight,
  isClear,
  plantJungle,
  playableArea,
  roadsOut,
  villageArea,
} from '../../src/render/themes/jungle/jungleLayout';

describe.each(levels)('jungle around $name', ({ map }) => {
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

  it('keeps the road free', () => {
    for (const { x, y } of roadsOut(map)) {
      const closest = Math.min(...plants.map((plant) => Math.hypot(plant.x - x, plant.z - y)));
      expect(closest).toBeGreaterThan(0.6);
    }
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
