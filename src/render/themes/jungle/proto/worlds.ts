// Throwaway prototype: three worlds around the map. /?look=a, b or c.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';
import { createRng } from '../../../../sim/rng';
import type { MapDef } from '../../../../sim/types';
import { Blocks } from '../../../blocks';
import { noise, patches, rand, smooth } from '../../../noise';
import { dirtRoad } from '../dirtRoad';
import { createJungleFloor, tilesOutside } from '../jungleFloor';
import { exitOf, isClear, type Plant, roadsOut, villageArea, besideRoad } from '../jungleLayout';
import { blend, type Rgb } from '../painting';
import { createUndergrowth } from '../smallThings';
import { type Kind, Model, plantShape, species } from './flora';
import { giantBones, hotSpring, lily, longNeck, mesa, reeds, totem, waterfall } from './landmarks';
import { createVillage2, hutSpots } from './village2';

export type LookId = 'a' | 'b' | 'c';
export const look = new URLSearchParams(location.search).get('look') as LookId | null;

/** What the floor's painter asks about a world. */
export interface FloorPaint {
  /** Darkness of the floor between the trees, from 0 to 1. */
  readonly wild: number;
  readonly paint: (x: number, y: number, base: Rgb) => Rgb;
  readonly bare: (x: number, y: number) => boolean;
}

type Low = readonly [Kind, number, number];
interface World {
  readonly spacing: number;
  readonly trees: readonly Low[];
  readonly low: readonly Low[];
  /** Share of spots with a tree, by tiles from the map. */
  readonly density: (out: number, x: number, z: number) => number;
  readonly lowDensity: number;
  readonly wild: number;
}

const worlds: Record<LookId, World> = {
  a: {
    spacing: 2,
    trees: [['kapok', 3.2, 4.6], ['kapok', 3, 4.2], ['kapok', 2.6, 3.6], ['tall', 4.2, 5.6], ['palm', 3, 4], ['treefern', 2, 2.8], ['kapok', 3.2, 4.4], ['tall', 3.8, 5], ['goldtree', 2.8, 3.8], ['palm', 2.8, 3.6], ['blossom', 2.6, 3.2]],
    low: [['bigleaf', 0.8, 1.2], ['bigleaf', 0.7, 1], ['shrub', 0.6, 0.95], ['fern', 0.45, 0.7], ['fern', 0.4, 0.65], ['flowers', 0.5, 0.75], ['mossrock', 0.4, 0.65], ['fallen', 0.45, 0.55], ['shrooms', 0.4, 0.55], ['treefern', 1, 1.5]],
    density: () => 1,
    lowDensity: 0.75,
    wild: 1,
  },
  b: {
    spacing: 2,
    trees: [['treefern', 2, 3.2], ['treefern', 1.8, 2.6], ['palm', 2.8, 3.8], ['kapok', 2.6, 3.4], ['goldtree', 2.4, 3.2], ['horsetail', 1.4, 2]],
    low: [['fern', 0.45, 0.7], ['flowers', 0.5, 0.8], ['flowers', 0.45, 0.7], ['cycad', 0.7, 1], ['horsetail', 0.9, 1.4], ['shrub', 0.5, 0.8], ['mossrock', 0.35, 0.6], ['bigleaf', 0.6, 0.9]],
    // Groves with sunny meadow between them.
    density: (out, x, z) => smooth(0.4, 0.56, patches(x * 0.21, z * 0.21, 71)) * 0.8 + smooth(9, 15, out) * 0.6,
    lowDensity: 0.55,
    wild: 0.28,
  },
  c: {
    spacing: 2.1,
    trees: [['conifer', 3.2, 4.8], ['conifer', 2.8, 4], ['araucaria', 3.6, 4.8], ['araucaria', 3.2, 4.2], ['cycad', 0.9, 1.2]],
    low: [['cycad', 0.65, 1], ['redrock', 0.5, 1], ['redrock', 0.35, 0.7], ['fern', 0.4, 0.6], ['flowers', 0.45, 0.65], ['shrub', 0.5, 0.7], ['conifer', 1, 1.5]],
    density: (out, x, z) => smooth(0.38, 0.56, patches(x * 0.24, z * 0.24, 75)) * 0.75 + smooth(9, 15, out) * 0.6,
    lowDensity: 0.5,
    wild: 0.35,
  },
};

const REACH = 26;
interface Sight { x: number; z: number; r: number }

/** The side in front of the map where neither end of the road goes, or one behind it. */
function freeSide(map: MapDef): { along: 'x' | 'z'; base: number; out: 1 | -1 } {
  const roads = roadsOut(map);
  const { width: w, height: h } = map;
  const sides = [
    { along: 'x', base: h - 0.5, out: 1, used: roads.some((r) => r.y > h) },
    { along: 'z', base: w - 0.5, out: 1, used: roads.some((r) => r.x > w) },
    { along: 'x', base: -0.5, out: -1, used: roads.some((r) => r.y < -1) },
    { along: 'z', base: -0.5, out: -1, used: roads.some((r) => r.x < -1) },
  ] as const;
  return sides.find(({ used }) => !used) ?? sides[0];
}

export function createWorld(map: MapDef, id: LookId): Group {
  const world = worlds[id];
  const rng = createRng([...map.id].reduce((seed, char) => seed * 31 + char.charCodeAt(0), 11));
  const road = dirtRoad(map);

  const roads = roadsOut(map);
  const exit = exitOf(map);
  const sights: Sight[] = [];
  const m = new Model();
  /** Plants on cliffs: shape, place, height and radius. */
  const onTop: [ReturnType<typeof plantShape>, number, number, number, number, number][] = [];
  const villageGround = villageArea(map);
  const inVillage = (x: number, z: number, r: number) =>
    x > villageGround.left - r && x < villageGround.right + r && z > villageGround.top - r && z < villageGround.bottom + r;

  // --- The river of b, or the terraces of c ---
  const side = freeSide(map);
  /** Where the river starts: at a cliff, or out of sight if one would hide the village. */
  let source = -1.4;
  const river = (x: number, z: number): number => {
    if (id !== 'b') return 9;
    const [a, b] = side.along === 'x' ? [x, z] : [z, x];
    if (a < source) return 9;
    const middle = side.base + side.out * (3.3 + (noise(a * 0.23, 3, 81) - 0.5) * 2.2);
    return Math.abs(b - middle) - (1.05 + (noise(a * 0.5, 9, 82) - 0.5) * 0.7);
  };
  /** Spots given as tiles along the free side and tiles out from the map. */
  const beside = (a: number, out: number) =>
    side.along === 'x' ? { x: a, z: side.base + side.out * out } : { x: side.base + side.out * out, z: a };
  const long = side.along === 'x' ? map.width : map.height;
  const tallSafe = (x: number, z: number, h: number, r: number) => isClear(map, { kind: 'rock', x, z, height: h, radius: r, shade: 1 });
  const onRoad = (x: number, z: number, r: number) => roads.some((t) => Math.hypot(t.x - x, t.y - z) < r + 0.75);
  const free = (x: number, z: number, r: number) =>
    tilesOutside(map, x, z) > r + 0.2 && !onRoad(x, z, r) && !inVillage(x, z, r * 0.8) && !sights.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r);
  const claim = (x: number, z: number, r: number) => sights.push({ x, z, r });
  /** The first spot, near to far, where something of this size stands freely and hides nothing. */
  const findSpot = (r: number, h: number, from: number, to: number, seed: number, behind = false) => {
    for (let i = 0; i < 700; i++) {
      const out = from + (to - from) * (i / 700);
      const [w, d] = [map.width + 2 * out, map.height + 2 * out];
      let q = rand(i, 1, seed) * 2 * (w + d);
      if (behind) q = q % (w + d);
      const [x, z] = q < w ? [q - 0.5 - out, -0.5 - out] : q < w + d ? [-0.5 - out, q - w - 0.5 - out] : q < 2 * w + d ? [q - w - d - 0.5 - out, map.height - 0.5 + out] : [map.width - 0.5 + out, q - 2 * w - d - 0.5 - out];
      if (free(x, z, r) && river(x, z) > r && tallSafe(x, z, h, r)) return { x, z };
    }
    return null;
  };

  if (id === 'b') {
    // A cliff where the river starts, on the side that shows its face.
    const head = beside(-1.3, 3.2);
    const [stone, moss] = [[0x8f8a80, 0xa39c8f, 0x868177, 0xada698], [0x739c45, 0x86ad50]] as const;
    const g = side.along === 'x';
    for (const [a, o, r, h, s] of [[-1.7, 0, 2, 2.5, 1], [-1.6, -2.3, 1.7, 3.2, 2], [-1.4, 2.2, 1.5, 1.7, 3], [-3.6, -1, 2.3, 3.9, 4]] as const) {
      const [x, z] = g ? [head.x + a, head.z + o * side.out] : [head.x + o * side.out, head.z + a];
      if (!tallSafe(x, z, h, r)) continue;
      mesa(m, x, z, r, h, s + 20, stone, moss);
      claim(x, z, r * 0.95);
    }
    const cliff = tallSafe(...((g ? [head.x - 1.7, head.z] : [head.x, head.z - 1.7]) as [number, number]), 2.5, 2);
    if (!cliff) source = -30;
    const [fx, fz] = g ? [head.x + 0.35, head.z] : [head.x, head.z + 0.35];
    if (cliff) waterfall(m, fx, fz, 2.62, 1.35, g);
    for (let a = cliff ? -0.6 : -12; a < long + 9; a += 0.42) {
      for (const bank of [-1, 1]) {
        for (let o = 0.2; o < 6.5; o += 0.1) {
          const p = beside(a, o);
          const next = beside(a, o + 0.1);
          const [here, there] = [river(p.x, p.z) > 0.02, river(next.x, next.z) > 0.02];
          if (bank < 0 ? !(here && !there) : !(!here && there)) continue;
          const i = Math.round(a * 10) + bank * 500;
          if (rand(i, 1, 91) < 0.72) m.solid.rock([p.x, 0.02, p.z], 0.1 + rand(i, 2, 91) ** 2 * 0.2, [0x97928a, 0xa9a294, 0x857f78][Math.abs(i) % 3] as number, { seed: i, flat: 0.7, moss: rand(i, 3, 91) > 0.6 ? 0.8 : 2 });
          else if (rand(i, 4, 91) < 0.75) reeds(m, p.x, p.z, i);
          break;
        }
      }
      const i = Math.round(a * 10);
      const mid = beside(a, 2 + rand(i, 5, 91) * 2.4);
      if (river(mid.x, mid.z) < -0.45) {
        if (rand(i, 6, 91) < 0.3) lily(m, mid.x, mid.z, 0.2 + rand(i, 7, 91) * 0.12, i);
        else if (rand(i, 6, 91) > 0.86) m.solid.rock([mid.x, 0.03, mid.z], 0.24, 0x97928a, { seed: i, moss: 0.7 });
      }
    }
    const [cx, cz] = [(map.width - 1) / 2, (map.height - 1) / 2];
    let best: { x: number; z: number; far: number } | null = null;
    // Where all of it is on screen, and nearest to the map.
    for (let i = 0; i < 3000; i++) {
      const [x, z] = [cx + (rand(i, 1, 55) - 0.5) * 30, cz + (rand(i, 2, 55) - 0.5) * 30];
      const [right, high] = [(x - z - cx + cz) * Math.SQRT1_2, -(x + z - cx - cz) * 0.408];
      const far = tilesOutside(map, x, z);
      if (Math.abs(right) > 9.2 || high > 2.9 || high < -4 || far < 2 || !free(x, z, 1.5) || river(x, z) < 1.4 || !tallSafe(x, z, 3.8, 1.5)) continue;
      if (!best || far < best.far) best = { x, z, far };
    }
    if (best) {
      const right = best.x - best.z - cx + cz > 0;
      longNeck(m, best.x, best.z, 1.05, right ? 2.2 : -0.6);
      claim(best.x, best.z, 1.9);
    }
  }

  if (id === 'c') {
    const strata = [0xb5764a, 0xcf9a68, 0xa86a45, 0xdbb07c, 0xbd8357];
    const grass = [0x7fa94a, 0x92b855] as const;
    // Terraces of red rock behind the map.
    for (let i = 0; i < 26; i++) {
      const r = 1.3 + rand(i, 3, 61) * 1.3;
      const h = 1.3 + rand(i, 4, 61) * 3;
      const spot = findSpot(r * 0.92, h, 1.3 + (i % 3) * 2.2, 9, 100 + i, true);
      if (!spot) continue;
      mesa(m, spot.x, spot.z, r, h, i, strata, grass);
      if (r > 1.7) mesa(m, spot.x - 0.3, spot.z - 0.3, r * 0.6, 0.9, i + 40, strata, grass, h);
      claim(spot.x, spot.z, r * 0.8);
      const tops: Kind[] = ['conifer', 'araucaria', 'shrub', 'cycad', 'fern', 'conifer', 'redrock'];
      for (let q = 0; q < 4; q++) {
        const [a, kind] = [rand(q, i, 62) * 6.3, tops[Math.floor(rand(q, i, 63) * tops.length)] as Kind];
        const tall = (kind === 'conifer' ? 1.9 : kind === 'araucaria' ? 2 : 0.6) * (0.8 + rand(q, i, 64) * 0.5);
        const far = r * (0.45 + rand(q, i, 65) * 0.25);
        const [x, z] = [spot.x + Math.cos(a) * far, spot.z + Math.sin(a) * far];
        if (tallSafe(x, z, h + tall, 0.6)) onTop.push([plantShape(kind, q), x, h + 0.06, z, tall, tall / species[kind].aspect]);
      }
    }
    for (const [i, [a, o, r]] of ([[long * 0.12, 3, 1.35], [long * 0.12 - 2.4, 4.4, 0.95], [long * 0.12 + 1.2, 5.6, 0.9], [long * 0.86, 3.4, 1.2]] as const).entries()) {
      const { x, z } = beside(a, o);
      if (!free(x, z, r)) continue;
      hotSpring(m, x, z, r, i + 2);
      claim(x, z, r * 1.25);
    }
    const p = beside(long * 0.52, 3.6);
    giantBones(m, p.x, p.z, 0.85, side.along === 'x' ? 0.12 : 1.45);
    for (const q of [-1.3, 0, 1.3]) claim(...(side.along === 'x' ? [p.x + q, p.z] : [p.x, p.z + q]) as [number, number], 0.8);
  }

  if (id === 'a') {
    // An overgrown shrine and carved poles where the dinos come from.
    const spot = findSpot(1.1, 1.8, 1.2, 6, 9, true);
    if (spot) { totem(m, spot.x, spot.z, 1.7, 3); totem(m, spot.x + 0.8, spot.z - 0.5, 1.3, 4); claim(spot.x, spot.z, 0.9); }
  }

  // --- Plants ---
  const plants: (Plant & { species: Kind; variant: number })[] = [];
  const add = ([kind, low, high]: Low, x: number, z: number, share = 1) => {
    const height = (low + rng() * (high - low)) * share;
    const radius = height / species[kind].aspect;
    const stem = kind === 'mossrock' || kind === 'redrock' || height < 1.3 ? radius * 0.75 : 0.45;
    const plant = { kind: 'bush' as const, species: kind, variant: Math.floor(rng() * 3), x, z, height, radius, shade: 0.88 + rng() * 0.22 };
    if (!isClear(map, plant) || onRoad(x, z, stem) || river(x, z) < stem * 0.8 + 0.25 || road.edge(x, z) < 0.15 + stem * 0.6) return false;
    if (sights.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + stem * 0.7)) return false;
    // Tall crowns must not hide what is worth seeing.
    if (height > 1.2 && sights.some((s) => { const d = x - s.x; return d > 0 && z > s.z && Math.hypot(d - height * 0.75, z - s.z - height * 0.75) < s.r + radius * 0.6; })) return false;
    plants.push(plant);
    return true;
  };
  const pick = (list: readonly Low[]) => list[Math.floor(rng() * list.length)] as Low;
  for (let gz = -REACH; gz < map.height + REACH; gz += world.spacing) {
    for (let gx = -REACH; gx < map.width + REACH; gx += world.spacing) {
      const [x, z] = [gx + (rng() - 0.5) * 1.2, gz + (rng() - 0.5) * 1.2];
      const out = tilesOutside(map, x, z);
      const wanted = rng() < world.density(out, x, z);
      const tree = wanted && ([1, 0.82, 0.66] as const).some((s) => add(pick(world.trees), x, z, s));
      // Where no tree may stand in the way, low plants grow in crowds.
      const n = tree ? (rng() < 0.4 ? 1 : 0) : out < 7 ? 3 : 2;
      for (let i = 0; i < n; i++) if (rng() < world.lowDensity) add(pick(world.low), x + (rng() - 0.5) * 2, z + (rng() - 0.5) * 2);
    }
  }
  // Trees that lean over the start of the road.
  const [start, next] = map.path;
  if (start && next) {
    const [dx, dz] = [Math.sign(start.x - next.x), Math.sign(start.y - next.y)];
    const cover: Kind = id === 'a' ? 'kapok' : id === 'b' ? 'goldtree' : 'conifer';
    for (const [before, aside, height] of [[2, 1.5, 2.2], [3.2, 1.4, 2.5], [4.4, 1.3, 3], [2.1, -1.5, 3.8], [3.6, -1.4, 4.1], [5.4, 0.2, 3.4], [6.2, 1.2, 3.6]] as const) {
      const plant = { kind: 'broad' as const, species: cover, variant: Math.floor(rng() * 3), x: start.x + dx * before - dz * aside, z: start.y + dz * before - dx * aside, height, radius: 1.4, shade: 1 };
      if (isClear(map, plant)) plants.push(plant);
    }
  }

  const blocks = new Blocks();
  plants.sort((p, q) => q.x + q.z - p.x - p.z);
  for (const p of plants) {
    const warm = (rand(Math.round(p.x * 50), Math.round(p.z * 50), 3) - 0.5) * 0.12;
    blocks.add(plantShape(p.species, p.variant), { x: p.x, z: p.z, width: p.radius, height: p.height, tint: new Color(p.shade * (1 + warm), p.shade, p.shade * (1 - warm)) });
  }

  // --- Floor ---
  const shadeOf = [
    ...plants,
    ...sights.filter(() => id !== 'c').map((s) => ({ kind: 'rock' as const, x: s.x, z: s.z, radius: s.r * 1.2, height: 1, shade: 1 })),
    ...hutSpots.map(([a, b, size]) => {
      const { x, y } = besideRoad(exit, a, b);
      return { kind: 'rock' as const, x, z: y, radius: size * 1.2, height: 0.6, shade: 1 };
    }),
  ];
  const water: readonly Rgb[] = [[47, 134, 156], [84, 179, 191], [142, 214, 214]];
  const floor: FloorPaint = {
    wild: world.wild,
    bare: (x, y) => river(x, y) < 0.1,
    paint: (x, y, base) => {
      if (id === 'c') {
        const dry = smooth(0.42, 0.62, patches(x * 0.5, y * 0.5, 77)) * smooth(0.6, 1.8, tilesOutside(map, x, y)) * smooth(0, 0.3, road.edge(x, y));
        const sand = blend([205, 160, 110], [184, 130, 86], patches(x * 1.7, y * 1.7, 78));
        return blend(base, sand, dry * 0.85);
      }
      const edge = river(x, y);
      if (edge > 0.45) return base;
      const sand = blend(base, [217, 194, 140], smooth(0.45, 0.2, edge));
      if (edge > 0.05) return sand;
      const a = side.along === 'x' ? [x, y] : [y, x];
      const ripple = noise((a[0] as number) * 1.1, (a[1] as number) * 5.5, 85);
      let color = blend(water[1] as Rgb, water[0] as Rgb, smooth(-0.15, -0.8, edge));
      if (ripple > 0.68) color = blend(color, water[2] as Rgb, 0.65);
      return blend(sand, blend(color, [226, 246, 240], smooth(-0.16, -0.05, edge) * 0.8), smooth(0.05, -0.02, edge));
    },
  };
  const facets = m.bake(1, 1, 0.8);
  for (const [{ positions, colors }, x, y, z, height, radius] of onTop) {
    for (let i = 0; i < positions.length; i += 3) facets.positions.push(x + (positions[i] as number) * radius, y + (positions[i + 1] as number) * height, z + (positions[i + 2] as number) * radius);
    for (const c of colors) facets.colors.push(c);
  }
  const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(facets.positions, 3)).setAttribute('color', new Float32BufferAttribute(facets.colors, 3));
  return new Group().add(
    ...blocks.build(),
    new Mesh(shape, new MeshBasicMaterial({ vertexColors: true })),
    createVillage2(exit),
    createJungleFloor(map, shadeOf, floor),
    createUndergrowth(map, road, floor.bare),
  );
}

