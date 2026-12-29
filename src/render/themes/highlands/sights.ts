import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import type { PlantKind } from '../jungle/flora';
import { growthOf } from '../jungle/flora';
import type { Foliage } from '../jungle/foliage';
import type { Plant } from '../jungle/jungleLayout';
import type { Sight, Site } from '../jungle/sights';

const { PI, cos, sin, round } = Math;

/** What cliffs are made of, and what grows on them. */
export interface CliffLook {
  /** Layers of rock, from the ground up. They start anywhere, and begin again. */
  readonly layers: readonly number[];
  readonly ledge: number;
  /** The ground on top, which hangs over the edge. */
  readonly top: readonly [number, number];
  readonly plants: readonly PlantKind[];
}
export const redCliffs: CliffLook = {
  layers: [0xe86a38, 0xff9a5c, 0xc04a26, 0xffb888, 0xf57f46, 0xa83c22, 0xff9460],
  ledge: 0xeba268,
  top: [0xc99a3e, 0xdcb350],
  plants: ['umbrella', 'dryGrass', 'cycad', 'redRock', 'conifer'],
};
const LAYER = 0.36;
const CORNERS = 11;
/** How far their foot reaches, for a radius of 1. */
const BASE = 1.08;
const CLIFFS = 28;
/** Leaves of grass that hang over each side of the edge. */
const FRINGE = 4;

/** The tiles that the bones take up around their middle, for a size of 1. */
const BONES_REACH = 2.95;
const BONE = [0xf3ead2, 0xdccfae] as const;

/** The same rock higher up, with the snow of the Frozen Pass on top. */
const snowyCliffs: CliffLook = {
  ...redCliffs,
  top: [0xe6f0f9, 0xffffff],
  plants: ['snowyConifer', 'conifer', 'snowdrift', 'snowyRock', 'redRock'],
};

/** Cliffs all around, hot springs, and the bones of a giant. */
export const highlandSights = (site: Site): void => sightsWith(site, redCliffs);
/** The same with snow on the cliffs. */
export const firstSnowSights = (site: Site): void => sightsWith(site, snowyCliffs);

function sightsWith(site: Site, look: CliffLook): void {
  // Those worth a look come first and get the best spots.
  site.add((x, z) => giantBones(x, z, 0.85), { seed: 3, near: true });
  for (const [i, size] of [1.05, 0.75].entries())
    site.add((x, z) => hotSpring(x, z, size, site.seed + i), {
      seed: 5 + i,
      from: 0.1,
      near: true,
    });
  cliffsAround(site, look);
}

/** Many cliffs of all sizes, with their feet off the map. */
export function cliffsAround(site: Site, look: CliffLook): void {
  for (let i = 0; i < CLIFFS; i++) {
    const radius = 1.2 + 1.3 * rand(i, 1, site.seed);
    const height = 1.2 + 2.8 * rand(i, 2, site.seed);
    // Half of them stand close to the map.
    const search = { seed: 20 + i, from: 0.4, to: i % 2 ? 14 : 6 };
    site.add((x, z) => cliff(x, z, radius, height, site.seed + i, look), search);
  }
}

/** A flat-topped rock in striped layers. Wide ones carry a smaller one, and all have something growing on top. */
export function cliff(
  x: number,
  z: number,
  radius: number,
  height: number,
  seed: number,
  look = redCliffs,
): Sight {
  const layers = Math.max(2, round(height / LAYER));
  const top = layers * LAYER;
  const upper = radius > 1.7 ? 2 : 0;
  return {
    x,
    z,
    radius: radius * BASE,
    height: top + upper * LAYER,
    build: (shape) => {
      mesa(shape, [0, 0, 0], radius, layers, seed, look);
      if (upper) mesa(shape, [-0.28, top, -0.28], radius * 0.58, upper, seed + 40, look);
    },
    plants: onTop(x, z, radius, top, seed, look.plants),
  };
}

function onTop(
  x: number,
  z: number,
  radius: number,
  top: number,
  seed: number,
  kinds: readonly PlantKind[],
): Plant[] {
  const count = 1 + Math.floor(radius);
  return Array.from({ length: count }, (_, i): Plant => {
    const chance = (choice: number) => rand(i, choice, seed);
    const kind = kinds[Math.floor(chance(1) * kinds.length)] ?? 'shrub';
    const { low, high, slim } = growthOf(kind);
    const height = mix(low, high, chance(2)) * (low > 1.5 ? 0.42 : 0.8);
    const turn = PI / 4 + (i / count - 0.3) * 2 * PI + chance(3);
    const far = radius * 0.62;
    return {
      kind,
      x: x + sin(turn) * far,
      z: z + cos(turn) * far,
      y: top + 0.08,
      height,
      radius: height / slim,
      shade: 0.95 + chance(4) * 0.15,
      choice: chance(5),
    };
  });
}

/** Layers of rock that jut out and step back, with grass that hangs over the edge. */
function mesa(
  { solid }: Foliage,
  [x, foot, z]: Triple,
  radius: number,
  layers: number,
  seed: number,
  look: CliffLook,
): void {
  const outline = Array.from({ length: CORNERS }, (_, i) => 0.8 + rand(i, 1, seed) * 0.32);
  const ring = (y: number, grow: number): Triple[] =>
    outline.map((out, i) => {
      const turn = -(i / CORNERS) * 2 * PI;
      return [x + cos(turn) * radius * out * grow, y, z + sin(turn) * radius * out * grow];
    });
  /** Joins two rings with a band of facets, which all look outwards. */
  const band = (lower: Triple[], upper: Triple[], colorAt: (i: number) => number) => {
    for (const [i, a] of lower.entries()) {
      const next = (i + 1) % CORNERS;
      const [b, c, d] = [lower[next], upper[next], upper[i]];
      if (b && c && d) solid.face([a, b, c, d], colorAt(i));
    }
  };
  const first = round(rand(3, 3, seed) * look.layers.length);
  let below = ring(foot, 1.1);
  for (let k = 0; k < layers; k++) {
    const share = (k + 1) / layers;
    const y = foot + LAYER * (k + 1);
    const grow = 1.1 - 0.16 * share;
    const face = ring(y, grow + (rand(k, 4, seed) - 0.5) * 0.09);
    const ledge = ring(y + 0.02, grow - 0.035);
    band(below, face, (i) => {
      const other = rand(i, k, seed) > 0.82 ? 1 : 0;
      return look.layers[(first + k + other) % look.layers.length] ?? look.ledge;
    });
    band(face, ledge, () => look.ledge);
    below = ledge;
  }
  const top = foot + layers * LAYER;
  const [edge, inner] = [ring(top + 0.07, 1.02), ring(top + 0.1, 0.55)];
  band(edge, inner, (i) => look.top[i % 2] ?? look.top[0]);
  for (const [i, from] of edge.entries()) {
    const to = edge[(i + 1) % CORNERS] ?? from;
    const [a, b] = [inner[i], inner[(i + 1) % CORNERS]];
    if (a && b) solid.face([a, b, [x, top + 0.12, z]], look.top[1]);
    const along = (t: number, down = 0): Triple => [
      mix(from[0], to[0], t),
      from[1] - down,
      mix(from[2], to[2], t),
    ];
    for (let q = 0; q < FRINGE; q++) {
      const tip = along((q + 0.5) / FRINGE, 0.14 + rand(i, q, seed) * 0.2);
      solid.face([along(q / FRINGE), tip, along((q + 1) / FRINGE)], look.top[q % 2] ?? look.top[0]);
    }
  }
}

/** Rings of a pool from the outside in: how far out, how high, and the colour up to the next one. */
type Rings = readonly (readonly [far: number, high: number, color: number])[];
const SPRING: Rings = [
  [1.22, 0.01, 0xe9d9b8],
  [1.1, 0.14, 0xf7ecd2],
  [1, 0.14, 0xe8963e],
  [0.93, 0.09, 0xf2c351],
  [0.8, 0.09, 0x7fcf9f],
  [0.64, 0.09, 0x3fb6bd],
  [0.36, 0.09, 0x1f8fae],
];
const SPRING_CORNERS = 26;

/** Warm water in rings of colour, in a bowl of pale stone. */
export const hotSpring = (x: number, z: number, radius: number, seed: number): Sight =>
  pool(x, z, radius, seed, SPRING, [0xcaa07c, 0xe3cfa8]);

/** Something in rings of colour, in a bowl with stones around it. */
export function pool(
  x: number,
  z: number,
  radius: number,
  seed: number,
  look: Rings,
  stones: readonly [number, number],
): Sight {
  const outline = Array.from({ length: SPRING_CORNERS }, (_, i) => {
    const turn = -(i / SPRING_CORNERS) * 2 * PI;
    const wave = 0.08 * sin(turn * 2 + seed) + 0.06 * sin(turn * 3 + seed * 2.3);
    return [turn, 0.95 + wave] as const;
  });
  const build = ({ solid }: Foliage) => {
    const rings = look.map(([grow, y], k) =>
      outline.map(([turn, out], i): Triple => {
        const far = radius * grow * (out + rand(i, k, seed) * 0.05);
        return [cos(turn) * far, y, sin(turn) * far];
      }),
    );
    for (const [k, ring] of rings.entries()) {
      const color = look[k]?.[2] ?? 0;
      for (const [i, a] of ring.entries()) {
        const next = (i + 1) % SPRING_CORNERS;
        const [b, c, d] = [ring[next] ?? a, rings[k + 1]?.[next], rings[k + 1]?.[i]];
        solid.face(c && d ? [a, b, c, d] : [a, b, [0, 0.09, 0]], color);
      }
    }
    for (let i = 0; i < 9; i++) {
      const turn = rand(i, 1, seed + 50) * 2 * PI;
      const at: Triple = [cos(turn) * radius * 1.22, 0.03, sin(turn) * radius * 1.22];
      const size = 0.09 + rand(i, 2, seed) * 0.14;
      solid.rock(at, size, stones[i % 2 ? 0 : 1], { seed: i, flat: 0.7 });
    }
  };
  return { x, z, radius: radius * 1.3, height: 0.2, shown: true, build };
}

/** The spine, ribs and skull of something much larger than any dino of today. It lies across the view. */
export function giantBones(x: number, z: number, size: number, turn = -0.6): Sight {
  const [c, s] = [cos(turn), sin(turn)];
  /** Tiles along the spine, up, and to its side. */
  const at = (along: number, y: number, aside: number): Triple => [
    (along * c - aside * s) * size,
    y * size,
    (along * s + aside * c) * size,
  ];
  const build = ({ solid }: Foliage) => {
    const spine = [
      at(-2.6, 0.03, 0.3),
      at(-1.7, 0.35, 0),
      at(-0.6, 0.95, 0),
      at(0.5, 0.95, 0),
      at(1.3, 0.45, 0),
      at(1.8, 0.25, 0),
    ];
    const thick = (t: number) => size * 0.09 * sin(PI * (0.08 + 0.85 * t)) + 0.02;
    solid.bend(spine, thick, (t) => BONE[round(t * 30) % 2 ? 0 : 1], 6);
    for (let i = 0; i < 7; i++) {
      const along = -1.3 + i * 0.36;
      const high = 0.95 - Math.abs(i - 3) * 0.1;
      for (const side of [-1, 1]) {
        const rib = [
          at(along, high - 0.05, 0),
          at(along - 0.05, high * 0.86, side * 0.5),
          at(along, high * 0.35, side * 0.68),
          at(along + 0.06, 0, side * 0.45),
        ];
        solid.bend(rib, (t) => size * mix(0.055, 0.025, t), BONE[i % 2 ? 0 : 1], 5);
      }
      solid.cone(at(along, high + 0.04, 0), size * 0.05, size * 0.22, BONE[1], undefined, 4);
    }
    solid.ball(at(2.25, 0.3, 0), size * 0.36, BONE[0], [1.1, 0.85, 0.85]);
    solid.ball(at(2.62, 0.2, 0), size * 0.25, BONE[0], [1.25, 0.7, 0.9]);
    for (const side of [-1, 1]) solid.ball(at(2.36, 0.42, side * 0.2), size * 0.1, 0x3b2a20);
  };
  return { x, z, radius: BONES_REACH * size, height: 0.95 * size, shown: true, build };
}
