import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { jungle, jungleSpots, placesFor } from '../../src/data/regions';
import { greatRiver, riverLevels, riverSpots } from '../../src/data/river';
import { groundAt, onScreen, RISE } from '../../src/render/screen';
import { createLandmark } from '../../src/render/themes/jungle/landmarks';
import { layTrail, type TrailLayout } from '../../src/render/themes/jungle/trailLayout';
import { tilesFromRiver } from '../../src/sim/river';

const MOST_PLACES = jungleSpots.length;
const layout = layTrail(jungle);
const pointsOf = ({ roads }: TrailLayout) =>
  roads.flatMap((road) => Array.from({ length: 121 }, (_, i) => road.point(i / 120)));
const roadPoints = pointsOf(layout);
/** This many levels, which are all the same one. */
const some = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ ...valleyLevel, id: `level${i}` }));

const fullRiver = { ...greatRiver, places: placesFor(some(riverSpots.length), riverSpots) };

describe('the map of levels', () => {
  it('has a place for every level, in playing order', () => {
    expect(jungle.places.map(({ level }) => level)).toEqual(levels);
  });

  it('has a road that leads from each place to the next', () => {
    const { roads } = layout;
    // The last one goes on to the next world.
    expect(roads).toHaveLength(levels.length + 1);
    for (const [i, { at }] of jungle.places.entries()) {
      expect(roads[i]?.point(1).distanceTo(groundAt(at))).toBeCloseTo(0);
      const next = roads[i + 1];
      if (next) expect(next.point(0).distanceTo(groundAt(at))).toBeCloseTo(0);
    }
  });

  it('starts at the village', () => {
    expect(layout.roads[0]?.point(0).distanceTo(groundAt(jungle.home))).toBeCloseTo(0);
  });

  it.each([...levels, ...riverLevels])('has something special at $name', ({ id }) => {
    expect(createLandmark(id).children.length).toBeGreaterThan(2);
  });

  it('has open ground in the clearings and the painted road under every road', () => {
    for (const { x, z } of [...layout.clearings, layout.home])
      expect(layout.wildness(x, z)).toBe(0);
    for (const { x, z } of roadPoints) {
      expect(layout.road.edge(x, z)).toBeLessThan(-0.1);
    }
  });

  it.each([
    ['its levels', jungle],
    ['as many levels as fit', { ...jungle, places: placesFor(some(MOST_PLACES), jungleSpots) }],
    ['the levels of the river', greatRiver],
    ['as many as fit there', fullRiver],
  ])('has plants that hide neither the road nor a clearing, with %s', (_, region) => {
    const layout = layTrail(region);
    expect(layout.plants.length).toBeGreaterThan(500);
    const spots = [...pointsOf(layout), ...layout.clearings].map(({ x, z }) => onScreen(x, z));
    const hiding = layout.plants.filter(({ x, z, height, radius }) => {
      const foot = onScreen(x, z);
      return spots.some(
        (spot) =>
          Math.abs(spot.x - foot.x) < radius && spot.y > foot.y && spot.y < foot.y + height * RISE,
      );
    });
    expect(hiding).toEqual([]);
  });

  it('has room for ten levels', () => {
    expect(MOST_PLACES).toBe(10);
  });

  it('spreads any number of levels along the same road, each on a spot of its own', () => {
    const all = placesFor(some(MOST_PLACES), jungleSpots);
    const bends = all.flatMap(({ at, via }) => [...via, at]);
    for (let count = 2; count <= MOST_PLACES; count++) {
      const places = placesFor(some(count), jungleSpots);
      expect(places).toHaveLength(count);
      expect(places.flatMap(({ at, via }) => [...via, at])).toEqual(bends);
      expect(places[0]?.at).toEqual(all[0]?.at);
      expect(places.at(-1)?.at).toEqual(all.at(-1)?.at);
    }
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

describe('the map of the river', () => {
  const { river, roads, clearings, home, plants } = layTrail(fullRiver);
  const fromWater = ({ x, z }: { x: number; z: number }) => tilesFromRiver({ river }, { x, y: z });

  it('has room for ten levels', () => {
    expect(riverSpots).toHaveLength(10);
  });

  it('has a road that comes from the jungle and crosses the water three times', () => {
    expect(onScreen(roads[0]?.point(0).x ?? 0, roads[0]?.point(0).z ?? 0).x).toBeLessThan(-15);
    const wet = pointsOf({ roads } as TrailLayout).map((point) => fromWater(point) < 0);
    expect(wet.filter((each, i) => each && !wet[i - 1])).toHaveLength(3);
  });

  it('has its levels and the village on dry ground', () => {
    for (const clearing of [...clearings, home]) expect(fromWater(clearing)).toBeGreaterThan(1);
    for (const { at } of fullRiver.places) expect(fromWater(groundAt(at))).toBeGreaterThan(0.5);
  });

  it('has nothing but reeds at the edge of the water', () => {
    const wet = plants.filter((plant) => fromWater(plant) < 0.2);
    expect(wet.length).toBeGreaterThan(20);
    expect(new Set(wet.map(({ kind }) => kind))).toEqual(new Set(['reeds']));
  });
});
