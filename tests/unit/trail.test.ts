import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { jungle } from '../../src/data/regions';
import { groundAt, onScreen, RISE } from '../../src/render/screen';
import { createLandmark } from '../../src/render/themes/jungle/landmarks';
import { layTrail } from '../../src/render/themes/jungle/trailLayout';

const layout = layTrail(jungle);
const roadPoints = layout.roads.flatMap((road) =>
  Array.from({ length: 61 }, (_, i) => road.point(i / 60)),
);

describe('the map of levels', () => {
  it('has a place for every level, in playing order', () => {
    expect(jungle.places.map(({ level }) => level)).toEqual(levels);
  });

  it('has a road that leads from each place to the next', () => {
    const { roads } = layout;
    expect(roads).toHaveLength(levels.length);
    for (const [i, { at }] of jungle.places.entries()) {
      expect(roads[i]?.point(1).distanceTo(groundAt(at))).toBeCloseTo(0);
      const next = roads[i + 1];
      if (next) expect(next.point(0).distanceTo(groundAt(at))).toBeCloseTo(0);
    }
  });

  it('starts at the village', () => {
    expect(layout.roads[0]?.point(0).distanceTo(groundAt(jungle.home))).toBeCloseTo(0);
  });

  it.each(levels)('has something special at $name', ({ id }) => {
    expect(createLandmark(id).children.length).toBeGreaterThan(2);
  });

  it('has open ground in the clearings and the painted road under every road', () => {
    for (const { x, z } of [...layout.clearings, layout.home])
      expect(layout.wildness(x, z)).toBe(0);
    for (const { x, z } of roadPoints) {
      expect(layout.road.edge(x, z)).toBeLessThan(-0.1);
    }
  });

  it('has plants that hide neither the road nor the middle of a clearing', () => {
    expect(layout.plants.length).toBeGreaterThan(500);
    const spots = [...roadPoints, ...layout.clearings].map(({ x, z }) => onScreen(x, z));
    const hiding = layout.plants.filter(({ x, z, height, radius }) => {
      const foot = onScreen(x, z);
      return spots.some(
        (spot) =>
          Math.abs(spot.x - foot.x) < radius && spot.y > foot.y && spot.y < foot.y + height * RISE,
      );
    });
    expect(hiding).toEqual([]);
  });

  it('is the same every time', () => {
    expect(layTrail(jungle).plants).toEqual(layout.plants);
  });

  it('finds the same spot on the ground and on the screen', () => {
    const { x, z } = groundAt({ x: 3, y: -2 });
    expect(onScreen(x, z).x).toBeCloseTo(3);
    expect(onScreen(x, z).y).toBeCloseTo(-2);
  });
});
