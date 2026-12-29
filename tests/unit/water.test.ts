import { Group, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { laterLevels } from '../../src/data/worlds';
import { Effects } from '../../src/render/effects';
import { dirtRoad } from '../../src/render/themes/jungle/dirtRoad';
import { plantJungle } from '../../src/render/themes/jungle/jungleLayout';
import { theMeadow } from '../../src/render/themes/jungle/land';
import { createRiverStones, stonyArea } from '../../src/render/themes/jungle/riverStones';
import { bankOf, waterColor } from '../../src/render/themes/jungle/water';
import { Wader } from '../../src/render/wade';
import { pathTiles, tileKey } from '../../src/sim/path';
import { tilesFromRiver } from '../../src/sim/river';

const GRASS = [100, 150, 70] as const;

const withRiver = laterLevels.filter(({ map }) => map.river);

describe.each(withRiver)('the river of $name', ({ map }) => {
  const bank = bankOf(map);
  const road = dirtRoad(map);

  it('shows water in the middle of the tiles where no tower can stand, and land on all others', () => {
    const onPath = pathTiles(map.path);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const edge = tilesFromRiver(map, { x, y });
        // The banks are a little uneven, so a tile right on the edge can look either way.
        if (onPath.has(tileKey({ x, y })) || Math.abs(edge) < 0.12) continue;
        const [red, , blue] = waterColor(GRASS, bank(x, y), road, x, y);
        expect(blue > red).toBe(edge < 0);
      }
    }
  });

  it('runs on past the map on both sides', () => {
    const { line } = map.river ?? { line: [] };
    for (const end of [line[0], line.at(-1)]) {
      const { x, y } = end ?? { x: 0, y: 0 };
      const out = Math.max(-y, y - map.height, -x, x - map.width);
      expect(out).toBeGreaterThan(25);
    }
  });

  it('has no plants in it but reeds', () => {
    for (const plants of [plantJungle(map), plantJungle(map, theMeadow)]) {
      expect(plants.length).toBeGreaterThan(100);
      const wet = plants.filter(({ x, z }) => tilesFromRiver(map, { x, y: z }) < 0);
      expect(wet.filter(({ kind }) => kind !== 'reeds')).toEqual([]);
    }
  });

  it('has stones along it, but not on the road', () => {
    const blocks = createRiverStones(stonyArea(map), bank, road).children as Mesh[];
    const corners = blocks.flatMap(({ geometry }) => {
      const position = geometry.getAttribute('position');
      return Array.from({ length: position.count }, (_, i) => [position.getX(i), position.getZ(i)]);
    }) as [number, number][];
    expect(corners.length).toBeGreaterThan(1000);
    for (const [x, z] of corners) {
      expect(bank(x, z)).toBeLessThan(0.3);
      expect(road.edge(x, z)).toBeGreaterThan(-0.25);
    }
  });

  it('lets dinos sink in and splash only while they walk through it', () => {
    const effects = new Effects();
    const wader = new Wader();
    const dino = new Group();
    const walkTo = (x: number, z: number, distance: number) => {
      const before = effects.model.children.length;
      dino.position.set(x, 0, z);
      wader.update(dino, (spot) => tilesFromRiver(map, spot), distance, 0.2, effects);
      return effects.model.children.length - before;
    };
    const middle = map.river?.line[4] ?? { x: 0, y: 0 };
    const [dry = middle] = map.path;
    expect(walkTo(dry.x, dry.y, 1)).toBe(0);
    expect(dino.position.y).toBeCloseTo(0);
    expect(walkTo(middle.x, middle.y, 4)).toBeGreaterThan(0);
    expect(dino.position.y).toBeLessThan(-0.03);
    // It stands still.
    expect(walkTo(middle.x, middle.y, 4)).toBe(0);
    expect(walkTo(dry.x, dry.y, 7)).toBe(0);
    expect(dino.position.y).toBeCloseTo(0);
  });
});

it('changes nothing on a map without a river', () => {
  const { map } = valleyLevel;
  const [bank, road] = [bankOf(map), dirtRoad(map)];
  expect(waterColor(GRASS, bank(3, 3), road, 3, 3)).toBe(GRASS);
  expect(createRiverStones(stonyArea(map), bank, road).children).toEqual([]);
});
