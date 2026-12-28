import { describe, expect, it } from 'vitest';
import { levels } from '../../src/data/levels';
import { laterLevels } from '../../src/data/worlds';
import {
  clearHeight,
  plantJungle,
  playableArea,
} from '../../src/render/themes/jungle/jungleLayout';
import { allOf, goingOver, type Land, meadowLand } from '../../src/render/themes/jungle/land';
import { type Sight, sightsAround } from '../../src/render/themes/jungle/sights';
import { tilesFromRiver } from '../../src/sim/river';

const tower = (x: number, z: number): Sight => ({
  x,
  z,
  radius: 1.2,
  height: 3,
  shown: true,
  build: (shape) => {
    shape.solid.box([1, 3, 1], [0, 1.5, 0], 0x888888);
  },
});
/** A land with a row of towers of rock. */
const rocky: Land = {
  ...meadowLand,
  sights: (site) => {
    for (let seed = 0; seed < 8; seed++) site.add(tower, { seed });
  },
};

describe.each([...levels, ...laterLevels])('sights around $name', ({ map }) => {
  const sights = sightsAround(map, allOf(rocky));

  it('stand apart, hide no tile and leave the water free', () => {
    expect(sights.length).toBeGreaterThan(3);
    for (const [i, { x, z, radius, height }] of sights.entries()) {
      expect(clearHeight(playableArea(map), x, z)).toBeGreaterThan(height);
      expect(tilesFromRiver(map, { x, y: z })).toBeGreaterThan(radius);
      for (const other of sights.slice(i + 1))
        expect(Math.hypot(x - other.x, z - other.z)).toBeGreaterThan(radius);
    }
  });

  it('have no plants in them', () => {
    const plants = plantJungle(map, allOf(rocky), sights);
    for (const { x, z, radius } of sights)
      expect(plants.filter((plant) => Math.hypot(plant.x - x, plant.z - z) < radius)).toEqual([]);
  });

  it('stand only on the side of their own land where two meet', () => {
    const country = goingOver(meadowLand, rocky, map);
    for (const { x, z } of sightsAround(map, country))
      expect(country.share(x, z)).toBeGreaterThan(0.7);
  });
});
