import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { clearHeight, isClear, plantJungle, roadsOut } from '../../src/render/jungleLayout';

const { width, height } = valley;

describe('jungle', () => {
  const plants = plantJungle(valley);

  it('is the same every time for one map, and different for another', () => {
    expect(plantJungle(valley)).toEqual(plants);
    expect(plantJungle({ ...valley, id: 'other' })).not.toEqual(plants);
  });

  it('never covers a playable tile', () => {
    expect(plants.filter((plant) => !isClear(valley, plant))).toEqual([]);
  });

  it('surrounds the map with trees', () => {
    const tall = plants.filter((plant) => plant.height > 1.5);
    const near = (x: number, z: number) =>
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
    for (const { x, y } of roadsOut(valley)) {
      const closest = Math.min(...plants.map((plant) => Math.hypot(plant.x - x, plant.z - y)));
      expect(closest).toBeGreaterThan(0.6);
    }
  });
});

describe('clearHeight', () => {
  it('limits things in front of the map by their distance, and nothing behind it', () => {
    expect(clearHeight(valley, width + 1.5, 4)).toBe(2);
    expect(clearHeight(valley, 5, height + 2.5)).toBe(3);
    expect(clearHeight(valley, 5, 4)).toBe(0);
    expect(clearHeight(valley, -3, 4)).toBe(Number.POSITIVE_INFINITY);
    expect(clearHeight(valley, 5, -3)).toBe(Number.POSITIVE_INFINITY);
    // Past the right-hand corner of the screen, where the view behind it misses the map.
    expect(clearHeight(valley, width + 10, 2)).toBe(Number.POSITIVE_INFINITY);
  });
});
