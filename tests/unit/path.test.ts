import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { pathLength, pathTiles, pointAt } from '../../src/sim/path';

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

describe('valley map', () => {
  it('has a path of straight runs inside the map', () => {
    valley.path.forEach((point, i) => {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThan(valley.width);
      expect(point.y).toBeLessThan(valley.height);
      const previous = valley.path[i - 1];
      if (previous) expect(previous.x === point.x || previous.y === point.y).toBe(true);
    });
  });
});
