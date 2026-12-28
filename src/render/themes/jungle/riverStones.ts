import { CircleGeometry, Color, ConeGeometry, Group } from 'three';
import type { MapDef } from '../../../sim/types';
import type { Part } from '../../bake';
import { Blocks } from '../../blocks';
import { noise, rand } from '../../noise';
import type { DirtRoad } from './dirtRoad';
import { type Area, playableArea } from './jungleLayout';
import { landAt, theJungle } from './land';
import { lit, looks } from './smallThings';
import type { Bank } from './water';

/** Tiles around a map with stones. */
const MARGIN = 9;
const TRIES_PER_TILE = 60;
const LILIES_PER_TILE = 12;
const SEED = 54;

const pad = lit({ parts: lily(false), colors: [], soft: true });
const foam = lit({ parts: foamRing(), colors: [], soft: true });
const bloom = lit({ parts: lily(true), colors: [], soft: true });

/** Where stones and lilies can be seen around a level. */
export function stonyArea(map: MapDef): Area {
  const { left, right, top, bottom } = playableArea(map);
  return {
    left: left - MARGIN,
    right: right + MARGIN,
    top: top - MARGIN,
    bottom: bottom + MARGIN,
  };
}

/**
 * Stones along the banks of a river and in the water on both sides of a ford, and lilies where it is open. A `wild` one
 * has big rocks in foam instead of lilies.
 */
export function createRiverStones(
  area: Area,
  bank: Bank,
  road: DirtRoad,
  country = theJungle,
  wild = false,
): Group {
  const stones = new Group();
  const { left, top } = area;
  const [width, height] = [area.right - left, area.bottom - top];
  const shape = lit(looks.pebble);
  const blocks = new Blocks();
  for (let i = 0; i < width * height * TRIES_PER_TILE; i++) {
    const chance = (choice: number) => rand(i, choice, SEED);
    const x = left + chance(1) * width;
    const z = top + chance(2) * height;
    const edge = bank(x, z);
    if (edge > 0.04) continue;
    const beside = road.edge(x, z);
    const onBank = edge > -0.14 && beside > 0.05 && noise(x * 1.4, z * 1.4, SEED) > 0.35;
    const alongFord = beside > 0.02 && beside < 0.13;
    const inStream = wild && edge < -0.2 && beside > 0.5 && chance(6) < 0.02;
    if (!onBank && !alongFord && !inStream) continue;
    const { pebbles } = landAt(country, x, z, chance(7));
    // Few are large, but for those in the stream.
    const size = inStream ? 1.8 + 2 * chance(3) : 0.8 + 2.2 * chance(3) ** 3;
    if (inStream) blocks.add(foam, { x, z, width: size, height: 1, turn: chance(4) * 6, tint: 1 });
    blocks.add(shape, {
      x,
      z,
      width: size,
      height: size,
      turn: chance(4) * Math.PI * 2,
      tint: new Color(pebbles[Math.floor(chance(5) * pebbles.length)]),
    });
  }
  for (let i = 0; i < (wild ? 0 : width * height * LILIES_PER_TILE); i++) {
    const chance = (choice: number) => rand(i, choice, SEED + 1);
    const x = left + chance(1) * width;
    const z = top + chance(2) * height;
    if (bank(x, z) > -0.42 || road.edge(x, z) < 0.5) continue;
    if (!landAt(country, x, z, chance(3)).flora.lilies) continue;
    // They grow in groups, and some are in bloom.
    if (noise(x * 0.9, z * 0.9, SEED + 2) < 0.6) continue;
    const size = 0.7 + 0.7 * chance(4);
    const turn = chance(5) * Math.PI * 2;
    blocks.add(chance(6) < 0.35 ? bloom : pad, { x, z, width: size, height: 1, turn, tint: 1 });
  }
  return stones.add(...blocks.build());
}

/** Foam around a rock, and longer behind it, just above the water. */
function foamRing(): Part[] {
  return [
    [
      new CircleGeometry(0.09, 9)
        .rotateX(-Math.PI / 2)
        .scale(1, 1, 1.25)
        .translate(0, 0.012, 0),
      0xa6dce0,
    ],
  ];
}

/** Two halves of a round leaf with a notch, just above the water. */
function lily(flower: boolean): Part[] {
  const half = (from: number, color: number): Part => [
    new CircleGeometry(0.17, 5, from, 2.8).rotateX(-Math.PI / 2).translate(0, 0.014, 0),
    color,
  ];
  const petals = Array.from({ length: flower ? 6 : 0 }, (_, i): Part => {
    const petal = new ConeGeometry(0.03, 0.12, 4).translate(0, 0.06, 0).rotateZ(-0.7);
    return [
      petal.rotateY((i / 6) * Math.PI * 2).translate(0, 0.02, 0),
      i % 2 ? 0xf4a6c4 : 0xfbd3e0,
    ];
  });
  return [half(0.3, 0x7fbf52), half(3.1, 0x69ab49), ...petals];
}
