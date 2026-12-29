import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { laterLevels } from '../../src/data/worlds';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { MapDetails, mixes, placeDetails } from '../../src/render/themes/jungle/mapDetails';
import { inRiver } from '../../src/sim/river';

describe.each(levels)('the small things on $name', ({ map }) => {
  const details = placeDetails(map);

  it('has its own mix, many to a tile, always in the same places', () => {
    const names = new Set(details.map(({ name }) => name));
    expect([...names].sort()).toEqual(Object.keys(mixes[map.id] ?? {}).sort());
    expect(details.length).toBeGreaterThan(4 * map.width * map.height);
    expect(placeDetails(map)).toEqual(details);
  });

  it('leaves the road clear, but for stones along its edge', () => {
    const road = dirtRoad(map);
    const onRoad = details.filter(({ x, z }) => road.edge(x, z) < 0);
    expect(onRoad.filter(({ name }) => name !== 'pebble')).toEqual([]);
    expect(onRoad.filter(({ x, z }) => road.edge(x, z) < -0.18)).toEqual([]);
    expect(onRoad.length).toBeGreaterThan(20);
  });
});

it('small things give way to a tower, and return when it is gone', () => {
  const details = new MapDetails(valleyLevel.map);
  const corners = () => {
    const onTile = { near: 0, all: 0 };
    for (const mesh of details.model.children as Mesh[]) {
      const position = mesh.geometry.getAttribute('position');
      onTile.all += position.count;
      for (let i = 0; i < position.count; i++) {
        // Things on the next tile may lean over a little.
        const [x, z] = [position.getX(i) - 7, position.getZ(i) - 1];
        if (Math.max(Math.abs(x), Math.abs(z)) < 0.2) onTile.near++;
      }
    }
    return onTile;
  };
  const before = corners();
  expect(before.near).toBeGreaterThan(0);
  details.cover([{ x: 7, y: 1 }]);
  expect(corners().near).toBe(0);
  expect(corners().all).toBeGreaterThan(before.all * 0.9);
  details.cover([]);
  expect(corners()).toEqual(before);
});

it.each(laterLevels)('nothing grows in the water of $name', ({ map }) => {
  const details = placeDetails(map);
  expect(details.length).toBeGreaterThan(500);
  expect(details.filter(({ x, z }) => inRiver(map, { x, y: z }))).toEqual([]);
});
