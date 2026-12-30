import type { Vec2 } from '../../../sim/types';
import type { Triple } from '../../dinos/look';
import { noise, rand } from '../../noise';
import { type CliffLook, cliffsAround, giantBones, pool } from '../highlands/sights';
import type { Foliage } from '../jungle/foliage';
import { roadsOut, villageArea } from '../jungle/jungleLayout';
import type { Sight, Site } from '../jungle/sights';

export const blackCliffs: CliffLook = {
  layers: [0x4a414a, 0x5d5157, 0x3e3640, 0x6c5d61, 0x524750],
  ledge: 0x74676b,
  top: [0x7a6c70, 0x8a7c7e],
  plants: ['burntTree', 'obsidian', 'basalt', 'greyGrass', 'ashPine'],
};

const { cos, sin } = Math;

/** Lava in a bowl of black stone, from the outside in. */
const LAVA = [
  [1.22, 0.01, 0x3e343b],
  [1.1, 0.14, 0x54474d],
  [1, 0.14, 0xb8350f],
  [0.93, 0.09, 0xf0561a],
  [0.72, 0.09, 0xff8a2a],
  [0.4, 0.09, 0xffc94a],
] as const;
/** Light from far below in a hole, from the outside in. */
const BLUE = [
  [1.22, 0.01, 0x3e343b],
  [1.1, 0.14, 0x54474d],
  [1, 0.14, 0x1c4a72],
  [0.93, 0.09, 0x2f86b8],
  [0.72, 0.09, 0x55c4e6],
  [0.4, 0.09, 0xc4f6ff],
] as const;
const STONES = [0x39333f, 0x554a53] as const;

/** Black cliffs, a stream of lava, a pool of it, and the bones of a giant. */
export function ashSights(site: Site): void {
  openSights(site);
  cliffsAround(site, blackCliffs);
}

/** The same without the cliffs, which leaves their room to trees. */
export function openSights(site: Site): void {
  for (const piece of lavaStream(site)) site.sights.push(piece);
  site.add((x, z) => giantBones(x, z, 0.85), { seed: 3, near: true });
  site.add((x, z) => pool(x, z, 0.8, site.seed, LAVA, STONES), { seed: 5, from: 0.1, near: true });
}

/** At the edge of the crater: the same as elsewhere, and two holes from which blue light comes up. */
export function edgeSights(site: Site): void {
  for (const seed of [11, 12])
    site.add((x, z) => pool(x, z, 0.7, seed, BLUE, STONES), { seed, from: 0.1, near: true });
  ashSights(site);
}

/** A pool of lava between black stones. */
export const lavaPool = (x: number, z: number, radius: number, seed: number): Sight =>
  pool(x, z, radius, seed, LAVA, STONES);

/** Rows of the mountain, and how many sides it has. */
const SIDES = 13;

/** The mountain of fire: a black cone with lava in its mouth, and some that runs down. */
export function fireMountain(x: number, z: number, radius: number, high: number): Sight {
  const outline = [
    [1, 0],
    [0.76, 0.26],
    [0.52, 0.62],
    [0.34, 1],
    [0.27, 1],
    [0.22, 0.88],
  ] as const;
  const colors = [0x3e343b, 0x54474d, 0x4a3f47, 0x63555c] as const;
  const build = ({ solid }: Foliage) => {
    solid.lathe(
      outline.map(([out, up]) => [out * radius, up * high] as const),
      (ring, side) => (ring > 2 ? 0xf0561a : (colors[(ring * 3 + side) % 4] ?? BANK)),
      SIDES,
    );
    solid.disc([0, 0.9 * high, 0], 0.24 * radius, YELLOW, SIDES);
    for (const [turn, down] of [
      [0.35, 0.08],
      [1.1, 0.4],
      [1.75, 0.2],
    ] as const) {
      const at = (out: number, up: number, bend = 0): Triple => [
        cos(turn + bend) * out * radius,
        up * high + 0.02,
        sin(turn + bend) * out * radius,
      ];
      const [out, up] = down > 0.3 ? [0.67, 0.4] : [0.87, 0.14];
      solid.bend(
        [at(0.32, 1.01), at(0.52, 0.62, 0.12), at(out, up)],
        (t) => (0.05 + 0.05 * t) * radius,
        () => ORANGE,
        5,
      );
    }
    for (let i = 0; i < 8; i++) {
      const turn = i * 0.8;
      const foot: Triple = [cos(turn) * radius, 0.05, sin(turn) * radius];
      solid.rock(foot, 0.16 + 0.12 * rand(i, 1, 65), STONES[i % 2] ?? STONES[0], { seed: i });
    }
  };
  return { x, z, radius: radius * 1.1, height: high, shown: true, build };
}

/** Tiles from the edge of the map to the middle of the stream, how far it winds, and how far it goes on. */
const AWAY = 2.7;
const WINDS = 0.7;
const GOES_ON = 13;
/** Tiles that it keeps from roads and the village. */
const ROOM = 1.6;
/** Tiles of stream in one piece, and rows and columns of facets in that. */
const PIECE = 2;
const ROWS = 9;
const COLUMNS = 7;
/** Half its width. */
const HALF = 0.68;
const [RED, ORANGE, YELLOW, CRUST] = [0xe8450f, 0xff7d1c, 0xffc53d, 0x5a3530];
const BANK = 0x3a3037;

/** The stream runs past one side of the map, whichever has the most room. */
function lavaStream({ map, seed }: Site): Sight[] {
  const { width, height } = map;
  const winding = (t: number) => WINDS * 2 * (noise(t * 0.28, 1, seed) - 0.5);
  /** Each goes on in the direction in which `t` grows. */
  const sides: readonly { readonly length: number; readonly at: (t: number) => Vec2 }[] = [
    { length: width, at: (t) => ({ x: t, y: -0.5 - AWAY + winding(t) }) },
    { length: height, at: (t) => ({ x: -0.5 - AWAY + winding(t), y: t }) },
    { length: width, at: (t) => ({ x: t, y: height - 0.5 + AWAY + winding(t) }) },
    { length: height, at: (t) => ({ x: width - 0.5 + AWAY + winding(t), y: t }) },
  ];
  const village = villageArea(map);
  const roads = roadsOut(map);
  const roomAt = ({ x, y }: Vec2) =>
    Math.min(
      ...roads.map((tile) => Math.hypot(x - tile.x, y - tile.y)),
      Math.hypot(
        Math.max(village.left - x, x - village.right, 0),
        Math.max(village.top - y, y - village.bottom, 0),
      ),
    );
  const middles = (length: number) =>
    Array.from({ length: Math.ceil((length + 2 * GOES_ON) / PIECE) }, (_, i) => {
      return -GOES_ON + (i + 0.5) * PIECE;
    });
  const free = sides.find(({ length, at }) => middles(length).every((t) => roomAt(at(t)) > ROOM));
  if (!free) return [];
  return middles(free.length).map((t) => {
    const { x, y } = free.at(t);
    return {
      x,
      z: y,
      radius: PIECE / 2 + 0.15,
      height: 0.1,
      shown: true,
      build: (shape) => flow(shape, free.at, t, { x, y }),
    };
  });
}

/** One piece of the stream, with its banks and stones beside it. */
function flow({ solid }: Foliage, at: (t: number) => Vec2, middle: number, from: Vec2): void {
  /** `aside` goes from -1 to 1 across the lava. */
  const point = (row: number, aside: number, y: number): Triple => {
    const t = middle + (row / ROWS - 0.5) * PIECE;
    const [here, next] = [at(t), at(t + 0.1)];
    const [dx, dy] = [next.x - here.x, next.y - here.y];
    const long = Math.hypot(dx, dy);
    // The same for both pieces that meet here.
    const wide = HALF * (0.75 + 0.6 * noise(t * 0.5, 2, 61));
    return [
      here.x - from.x - (dy / long) * aside * wide,
      y,
      here.y - from.y + (dx / long) * aside * wide,
    ];
  };
  const quad = (row: number, sides: readonly [number, number], high: readonly [number, number]) => {
    const [[a, b], [low, up]] = [sides, high];
    return [
      point(row, a, low),
      point(row, b, up),
      point(row + 1, b, up),
      point(row + 1, a, low),
    ] as const;
  };
  const hot = (corners: readonly [Triple, Triple, Triple], aside: number) => {
    const [x, y] = [0, 2].map((k) =>
      corners.reduce((sum, corner) => sum + (corner[k] ?? 0) / 3, 0),
    );
    solid.face(corners, heatAt((x ?? 0) + from.x, (y ?? 0) + from.y, aside));
  };
  for (let row = 0; row < ROWS; row++) {
    for (let i = 0; i < COLUMNS; i++) {
      const [left, right] = [(2 * i) / COLUMNS - 1, (2 * (i + 1)) / COLUMNS - 1];
      const [a, b, c, d] = quad(row, [left, right], [0.03, 0.03]);
      const aside = Math.abs(left + right) / 2;
      hot([a, b, c], aside);
      hot([a, c, d], aside);
    }
    solid.face(quad(row, [-1.35, -1], [0.005, 0.07]), BANK);
    solid.face(quad(row, [1, 1.35], [0.07, 0.005]), BANK);
    const chance = (choice: number) => rand(middle * ROWS + row, choice, 62);
    for (const side of [-1, 1]) {
      if (chance(10 + side) > 0.35) continue;
      const size = 0.09 + 0.14 * chance(20 + side);
      const spot = point(row + chance(30 + side), side * 1.2, 0.04);
      solid.rock(spot, size, STONES[row % 2] ?? STONES[0], { seed: row + 3 * side, rough: 0.4 });
    }
  }
}

/** Bright in patches, red at the edge, with dark crust that drifts on it. `aside` is 0 in the middle and 1 at the bank. */
function heatAt(x: number, y: number, aside: number): number {
  if (noise(x * 1.5, y * 1.5, 64) > 0.68) return CRUST;
  const heat = noise(x * 1.3, y * 1.3, 63) - 0.45 * aside ** 3;
  return heat > 0.58 ? YELLOW : heat > 0.24 ? ORANGE : RED;
}
