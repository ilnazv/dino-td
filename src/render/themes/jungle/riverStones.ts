import { Color, Group } from 'three';
import type { MapDef } from '../../../sim/types';
import { Blocks } from '../../blocks';
import { noise, rand } from '../../noise';
import type { DirtRoad } from './dirtRoad';
import { playableArea } from './jungleLayout';
import { lit, looks } from './smallThings';
import type { Bank } from './water';

/** Tiles around the map with stones. */
const MARGIN = 9;
const TRIES_PER_TILE = 60;
const SEED = 54;

/** Stones along the banks of a river, and in the water on both sides of a ford. */
export function createRiverStones(map: MapDef, bank: Bank, road: DirtRoad): Group {
  const stones = new Group();
  if (!map.river) return stones;
  const { left, right, top, bottom } = playableArea(map);
  const [width, height] = [right - left + 2 * MARGIN, bottom - top + 2 * MARGIN];
  const shape = lit(looks.pebble);
  const { colors } = looks.pebble;
  const blocks = new Blocks();
  for (let i = 0; i < width * height * TRIES_PER_TILE; i++) {
    const chance = (choice: number) => rand(i, choice, SEED);
    const x = left - MARGIN + chance(1) * width;
    const z = top - MARGIN + chance(2) * height;
    const edge = bank(x, z);
    if (edge > 0.04) continue;
    const beside = road.edge(x, z);
    const onBank = edge > -0.14 && beside > 0.05 && noise(x * 1.4, z * 1.4, SEED) > 0.35;
    const alongFord = beside > 0.02 && beside < 0.13;
    if (!onBank && !alongFord) continue;
    // Few are large.
    const size = 0.8 + 2.2 * chance(3) ** 3;
    blocks.add(shape, {
      x,
      z,
      width: size,
      height: size,
      turn: chance(4) * Math.PI * 2,
      tint: new Color(colors[Math.floor(chance(5) * colors.length)]),
    });
  }
  return stones.add(...blocks.build());
}
