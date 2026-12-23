import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { crossing, spiral } from '../../src/data/maps';
import { pathLength, pathTiles, pointAt } from '../../src/sim/path';
import type { Vec2 } from '../../src/sim/types';

const corner = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 3, y: 2 },
];

describe('path', () => {
  it('adds up its straight runs', () => {
    expect(pathLength(corner)).toBe(5);
  });

  it('follows corners and reports the direction of travel', () => {
    expect(pointAt(corner, 1.5)).toEqual({ x: 1.5, y: 0, heading: 0 });
    expect(pointAt(corner, 4)).toEqual({ x: 3, y: 1, heading: Math.PI / 2 });
  });

  it('goes straight back before its start and stops at its end', () => {
    expect(pointAt(corner, -1.5)).toEqual({ x: -1.5, y: 0, heading: 0 });
    expect(pointAt(corner, 99)).toMatchObject({ x: 3, y: 2 });
  });

  it('covers every tile it crosses', () => {
    expect([...pathTiles(corner)]).toEqual(['0,0', '1,0', '2,0', '3,0', '3,1', '3,2']);
  });
});

describe.each(levels)('the path of $name', ({ map: { path, width, height } }) => {
  it('has straight runs inside the map', () => {
    path.forEach((point, i) => {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThan(width);
      expect(point.y).toBeLessThan(height);
      const previous = path[i - 1];
      if (previous) expect(previous.x === point.x || previous.y === point.y).toBe(true);
    });
  });

  it('comes in and leaves straight across an edge of the map', () => {
    // One tile further out at each end is off the map.
    const outside = [pointAt(path, -1), stepPast(path)];
    for (const { x, y } of outside) {
      expect(x < 0 || y < 0 || x >= width || y >= height).toBe(true);
    }
  });
});

/** One tile past the end of the path. */
function stepPast(path: readonly Vec2[]): Vec2 {
  const { x, y, heading } = pointAt(path, pathLength(path));
  return { x: x + Math.round(Math.cos(heading)), y: y + Math.round(Math.sin(heading)) };
}

describe.each([
  [crossing, 2],
  [spiral, 2],
])('where the path of $id crosses itself', ({ path }, crossings) => {
  it('goes straight on, the second time across the first', () => {
    const visits = new Map<string, number[]>();
    for (let distance = 0; distance <= pathLength(path); distance++) {
      const { x, y } = pointAt(path, distance);
      const key = `${Math.round(x)},${Math.round(y)}`;
      visits.set(key, [...(visits.get(key) ?? []), distance]);
    }
    const crossed = [...visits.values()].filter((distances) => distances.length > 1);
    expect(crossed).toHaveLength(crossings);
    for (const distances of crossed) {
      const [first, second] = distances.map((distance) => {
        const [before, after] = [pointAt(path, distance - 0.4), pointAt(path, distance + 0.4)];
        expect(after.heading).toBe(before.heading);
        return after.heading;
      });
      expect(Math.abs(Math.cos((first ?? 0) - (second ?? 0)))).toBeCloseTo(0);
    }
  });
});
