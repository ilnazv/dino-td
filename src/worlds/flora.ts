// Throwaway prototype: detailed plants for the world around the map.
import { BufferGeometry, Color, IcosahedronGeometry, Vector3 } from 'three';
import type { Facets } from '../render/bake';
import { mix, rand } from '../render/noise';
import { bakeLight, GAME_CAMERA_OFFSET } from '../render/stage';
import { Kit } from '../render/towers/kit';

export type T3 = readonly [number, number, number];
const { PI, cos, sin } = Math;
const toCamera = GAME_CAMERA_OFFSET.clone().normalize();
const up = new Vector3(0, 1, 0);

/** Solid shapes, and leaves as thin as paper that are seen from both sides. */
export class Model {
  readonly solid = new Kit();
  readonly thin = new Kit();
  tri(a: T3, b: T3, c: T3, color: number, thin = true): this {
    const shape = new BufferGeometry().setFromPoints([a, b, c].map((p) => new Vector3(...p)));
    (thin ? this.thin : this.solid).add(shape, color);
    return this;
  }
  quad(a: T3, b: T3, c: T3, d: T3, color: number, thin = false): this {
    return this.tri(a, b, c, color, thin).tri(a, c, d, color, thin);
  }
  /** Works the light in. `height` divides y, for plants that are placed by height and radius. */
  bake(height = 1, radius = 1, dark = 0.6): Facets {
    const positions: number[] = [];
    const tints: number[] = [];
    for (const [kit, thin] of [
      [this.solid, false],
      [this.thin, true],
    ] as const) {
      const shape = kit.build();
      const [p, c] = [shape.getAttribute('position'), shape.getAttribute('color')];
      if (!p) continue;
      for (let i = 0; i < p.count; i += 3) {
        let corners = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k));
        const [a, b, d] = corners as [Vector3, Vector3, Vector3];
        const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
        if (normal.dot(toCamera) < (thin ? 0 : -0.02)) {
          if (!thin) continue;
          normal.negate();
          corners = [a, d, b];
        }
        if (thin) normal.lerp(up, 0.45).normalize();
        const y = (a.y + b.y + d.y) / 3 / height;
        const shade = mix(dark, 1.08, Math.min(1, Math.max(0, y)));
        const light = bakeLight(new Color(c.getX(i), c.getY(i), c.getZ(i)), normal);
        light.multiplyScalar(shade);
        for (const q of corners) {
          positions.push(q.x / radius, q.y / height, q.z / radius);
          tints.push(light.r, light.g, light.b);
        }
      }
    }
    return { positions, colors: tints };
  }
}

export type Greens = readonly [number, number, number, number];
export const greens = {
  deep: [0x23602f, 0x34803a, 0x4b9a42, 0x74b651],
  fresh: [0x2f7434, 0x4a953d, 0x67ae46, 0x98c95a],
  olive: [0x4a6b2c, 0x6b8a36, 0x8da644, 0xb7c25c],
  teal: [0x1f5f4b, 0x2f7f5c, 0x469a68, 0x7dbf7c],
  pine: [0x24523b, 0x346b48, 0x4b8455, 0x7ea766],
  gold: [0x9a6a24, 0xc08a2f, 0xdba83e, 0xf0cb62],
  blossom: [0x9a5068, 0xc47488, 0xdd9aa6, 0xf3c9cb],
} as const satisfies Record<string, Greens>;

/** A rough ball of foliage, dark below and bright on top, with single leaves standing out. */
export function clump(
  m: Model,
  [x, y, z]: T3,
  r: number,
  tall: number,
  g: Greens,
  seed: number,
  leaves = 26,
  leaf = 0.17,
): void {
  const ico = new IcosahedronGeometry(1, 1);
  const p = ico.getAttribute('position');
  const pts: Vector3[] = [];
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3().fromBufferAttribute(p, i);
    const key = Math.round(v.x * 40) * 31 + Math.round(v.y * 40) * 977;
    const grow = 0.86 + 0.26 * rand(key, Math.round(v.z * 40), seed);
    // Flat below, like a canopy.
    const h = v.y < 0 ? v.y * 0.55 : v.y;
    pts.push(new Vector3(x + v.x * grow * r, y + h * grow * tall, z + v.z * grow * r));
  }
  for (let i = 0; i < pts.length; i += 3) {
    const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]] as [Vector3, Vector3, Vector3];
    const level = ((a.y + b.y + c.y) / 3 - y) / tall + (rand(i, 3, seed) - 0.5) * 0.35;
    const color = level < -0.15 ? g[0] : level < 0.45 ? g[1] : g[2];
    m.tri(a.toArray(), b.toArray(), c.toArray(), color, false);
  }
  for (let i = 0; i < leaves; i++) {
    const turn = PI / 4 + (rand(i, 1, seed) - 0.5) * PI * 1.7;
    const lift = -0.15 + rand(i, 2, seed) * 1.5;
    const out = new Vector3(sin(turn) * cos(lift), sin(lift), cos(turn) * cos(lift));
    const root = new Vector3(x + out.x * r * 0.93, y + out.y * tall * 0.93, z + out.z * r * 0.93);
    const down = new Vector3(out.x, -0.55, out.z).normalize();
    const along = down.multiplyScalar(0.8).add(out.clone().multiplyScalar(0.55)).normalize();
    const side = new Vector3().crossVectors(along, out).normalize();
    const size = leaf * (0.75 + 0.6 * rand(i, 4, seed));
    const mid = root.clone().addScaledVector(along, size * 0.5);
    const tip = root.clone().addScaledVector(along, size);
    const [l, q] = [-1, 1].map((s) => mid.clone().addScaledVector(side, s * size * 0.3)) as [
      Vector3,
      Vector3,
    ];
    const bright = out.y > 0.35 ? g[3] : g[2];
    m.tri(root.toArray(), l.toArray(), tip.toArray(), bright);
    m.tri(root.toArray(), tip.toArray(), q.toArray(), out.y > 0.35 ? g[2] : g[1]);
  }
}

/** An arching leaf with a saw-like edge, as on palms and tree ferns. */
export function frond(
  m: Model,
  at: T3,
  turn: number,
  length: number,
  width: number,
  { rise = 0.5, droop = 1.1, steps = 7, color = greens.fresh as Greens, gap = 0.62 } = {},
): void {
  const [c, s] = [cos(turn), sin(turn)];
  const point = (t: number, side: number, drop = 0): T3 => {
    const out = length * (t - 0.12 * t * t);
    const y = at[1] + length * (rise * t - droop * t * t) - drop;
    return [at[0] + c * out - s * side, y, at[2] + s * out + c * side];
  };
  for (let i = 0; i < steps; i++) {
    const [t0, t1] = [i / steps, (i + gap + 0.3) / steps];
    const w = width * sin(PI * Math.min(1, 0.16 + 0.8 * ((i + 0.5) / steps))) ** 0.8;
    for (const side of [-1, 1]) {
      const tip = Math.min(1.04, t1 + 0.7 / steps);
      const tone = side > 0 ? color[i % 2 ? 2 : 3] : color[i % 2 ? 1 : 2];
      m.tri(point(t0, 0), point(Math.min(1, t1), 0), point(tip, side * w, w * 0.42), tone);
    }
  }
}

function trunk(m: Model, points: readonly T3[], from: number, to: number, a: number, b: number) {
  m.solid.bend(points, (t) => mix(from, to, t ** 0.7), (t, k) => ((Math.round(t * 20) + Math.round(k * 6)) % 3 ? a : b), 7);
}
function buttress(m: Model, count: number, reach: number, high: number, color: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * 2 * PI + rand(i, 1, seed);
    const [c, s] = [cos(turn), sin(turn)];
    const [w, far] = [0.05, reach * (0.8 + rand(i, 2, seed) * 0.5)];
    const [top, foot]: [T3, T3] = [[c * 0.08, high, s * 0.08], [c * far, 0, s * far]];
    const [l, r]: [T3, T3] = [[-s * w * 1.6, 0, c * w * 1.6], [s * w * 1.6, 0, -c * w * 1.6]];
    m.tri(top, foot, l, color, false).tri(top, r, foot, color, false).tri(top, l, foot, color, false).tri(top, foot, r, color, false);
  }
}
/** A creeper hanging down, with leaves and maybe flowers. */
function liana(m: Model, [x, y, z]: T3, length: number, seed: number, flower?: number): void {
  m.solid.log([x, y, z], [x + 0.03, y - length, z], 0.012, 0x4c6b2e, { sides: 3 });
  for (let i = 1; i < 6; i++) {
    const [h, s] = [y - (length * i) / 5.4, i % 2 ? 1 : -1];
    const w = 0.055 + rand(i, 3, seed) * 0.03;
    const color = flower && i === 5 ? flower : i % 2 ? 0x5c9c42 : 0x7cb850;
    m.tri([x, h, z], [x + s * w, h - 0.03, z - s * w], [x + s * w * 0.3, h - 0.13, z - s * w * 0.3], color);
  }
}

export type Kind =
  | 'kapok' | 'blossom' | 'tall' | 'palm' | 'treefern' | 'conifer' | 'araucaria' | 'cycad'
  | 'burnt' | 'ice' | 'basalt' | 'glowcap' | 'glowfern' | 'crystal' | 'drygrass' | 'snowrock' | 'vent' | 'obsidian' | 'horsetail' | 'bigleaf' | 'fern' | 'flowers' | 'shrub' | 'mossrock' | 'redrock' | 'fallen' | 'shrooms' | 'goldtree';

interface Species { readonly aspect: number; readonly dark?: number; readonly make: (m: Model, seed: number) => void }

function canopyTree(g: Greens, wood: number, light: number, flower?: number, vines = 3): Species['make'] {
  return (m, seed) => {
    const lean = (rand(seed, 1, 5) - 0.5) * 0.2;
    trunk(m, [[0, 0, 0], [lean, 0.5, 0], [lean * 0.6, 1, 0]], 0.17, 0.1, wood, light);
    buttress(m, 6, 0.36, 0.42, wood, seed);
    for (let i = 0; i < 3; i++) {
      const turn = i * 2.1 + seed;
      m.solid.log([lean, 0.7, 0], [cos(turn) * 0.5, 1.1, sin(turn) * 0.5], 0.06, wood, { r2: 0.035, sides: 5 });
    }
    // The crown: a high one in the middle, and lower ones around it.
    for (let i = 0; i < 6; i++) {
      const turn = PI / 4 + (i / 6) * 2 * PI + (rand(i, 6, seed) - 0.5) * 0.5;
      const far = 0.5 + rand(i, 7, seed) * 0.13;
      const at: T3 = [sin(turn) * far, 1.05 + rand(i, 8, seed) * 0.17, cos(turn) * far];
      clump(m, at, 0.38 + rand(i, 9, seed) * 0.09, 0.27, g, seed * 10 + i, 22);
    }
    clump(m, [0, 1.36, 0], 0.5, 0.36, g, seed * 10 + 7, 34);
    clump(m, [0.12, 1.25, 0.5], 0.33, 0.25, g, seed * 10 + 8, 18);
    for (let i = 0; i < vines; i++) {
      const turn = PI / 4 + (i - (vines - 1) / 2) * 0.75 + (rand(i, 2, seed) - 0.5) * 0.4;
      liana(m, [sin(turn) * 0.72, 1.0, cos(turn) * 0.72], 0.35 + rand(i, 5, seed) * 0.3, seed + i, i % 2 ? flower : undefined);
    }
  };
}

export const species: Record<Kind, Species> = {
  kapok: { aspect: 1.72, dark: 0.5, make: canopyTree(greens.deep, 0x6b4c35, 0x7d5a3e, 0xf0705a) },
  goldtree: { aspect: 1.72, dark: 0.55, make: canopyTree(greens.olive, 0x7a5a3c, 0x8b6946, undefined, 1) },
  blossom: { aspect: 1.72, dark: 0.55, make: canopyTree(greens.blossom, 0x5f4436, 0x745443, undefined, 0) },
  tall: {
    aspect: 2.5,
    dark: 0.5,
    make: (m, seed) => {
      trunk(m, [[0, 0, 0], [0.05, 1, 0], [0, 2.1, 0]], 0.13, 0.07, 0x86694a, 0x97795a);
      buttress(m, 5, 0.3, 0.6, 0x86694a, seed);
      for (const [i, [y, far, n]] of ([[1.25, 0.5, 3], [1.65, 0.5, 5], [2.0, 0.28, 3]] as const).entries())
        for (let k = 0; k < n; k++) {
          const turn = (k / n) * 2 * PI + i + seed;
          const at: T3 = [sin(turn) * far, y + rand(k, i, seed) * 0.15, cos(turn) * far];
          m.solid.log([0.02, y - 0.25, 0], at, 0.035, 0x7a5d40, { sides: 4 });
          clump(m, at, 0.36, 0.2, greens.fresh, seed * 20 + i * 5 + k, 18, 0.15);
        }
      clump(m, [0, 2.25, 0], 0.36, 0.25, greens.fresh, seed * 20 + 19, 22, 0.15);
    },
  },
  palm: {
    aspect: 2,
    make: (m, seed) => {
      const lean = 0.18 + rand(seed, 2, 8) * 0.25;
      const line: T3[] = [[-lean, 0, lean], [-lean * 0.6, 0.6, lean * 0.6], [-lean * 0.15, 1.2, lean * 0.15], [0, 1.65, 0]];
      m.solid.bend(line, (t) => mix(0.11, 0.055, t), (t) => (Math.floor(t * 18) % 2 ? 0xa98458 : 0x8a6741), 7);
      for (let i = 0; i < 10; i++)
        frond(m, [0, 1.65, 0], (i / 10) * 2 * PI + seed, 0.95 + (i % 3) * 0.08, 0.2, { rise: 0.62 - (i % 2) * 0.38, droop: 0.95, steps: 8 });
      for (let i = 0; i < 4; i++) m.solid.ball([sin(i * 1.6) * 0.09, 1.56, cos(i * 1.6) * 0.09], 0.065, i % 2 ? 0x8b5a2e : 0xc98a35, [1, 1.1, 1], 0);
    },
  },
  treefern: {
    aspect: 1.35,
    make: (m, seed) => {
      m.solid.bend([[0, 0, 0], [0.05, 0.5, 0], [0, 1, 0]], (t) => mix(0.13, 0.085, t), (t, k) => ((Math.floor(t * 14) + Math.floor(k * 6)) % 2 ? 0x5a4030 : 0x75553c), 7);
      for (let i = 0; i < 9; i++) frond(m, [0, 0.98, 0], (i / 9) * 2 * PI + seed, 1.02, 0.2, { rise: 0.72, droop: 0.95, steps: 9, gap: 0.75, color: greens.fresh });
      for (let i = 0; i < 6; i++) frond(m, [0, 1.0, 0], (i / 6) * 2 * PI + seed + 0.3, 0.66, 0.15, { rise: 1.15, droop: 0.95, steps: 7, gap: 0.75, color: greens.olive });
      for (let i = 0; i < 3; i++) {
        const [c, s] = [cos(i * 2.1 + seed), sin(i * 2.1 + seed)];
        m.solid.bend([[c * 0.04, 1, s * 0.04], [c * 0.09, 1.25, s * 0.09], [c * 0.19, 1.31, s * 0.19], [c * 0.19, 1.22, s * 0.19]], () => 0.02, 0xa7bf58, 4);
      }
    },
  },
  conifer: {
    aspect: 2.5,
    dark: 0.5,
    make: (m, seed) => {
      m.solid.log([0, 0, 0], [0, 2.2, 0], 0.12, 0x80543a, { r2: 0.04, sides: 7 });
      buttress(m, 5, 0.26, 0.3, 0x80543a, seed);
      for (let tier = 0; tier < 7; tier++) {
        const t = tier / 6;
        const n = 10 - tier;
        for (let i = 0; i < n; i++)
          frond(m, [0, 0.62 + t * 1.65, 0], (i / n) * 2 * PI + tier * 0.7 + seed, mix(0.98, 0.26, t) * (0.9 + rand(i, tier, seed) * 0.2), mix(0.25, 0.11, t), { rise: 0.12 + t * 0.2, droop: 0.5, steps: 4, gap: 0.8, color: greens.pine });
      }
    },
  },
  araucaria: {
    aspect: 2.3,
    dark: 0.55,
    make: (m, seed) => {
      trunk(m, [[0, 0, 0], [0.04, 1, 0], [0, 2, 0]], 0.13, 0.06, 0x8f6148, 0xa3735a);
      buttress(m, 5, 0.27, 0.25, 0x8f6148, seed);
      // Bare below, with a flat crown like an umbrella.
      for (const [y, n, far] of [[1.45, 5, 0.75], [1.8, 7, 0.68], [2.05, 5, 0.35]] as const)
        for (let i = 0; i < n; i++) {
          const turn = (i / n) * 2 * PI + y * 3 + seed;
          const at: T3 = [cos(turn) * far, y + 0.17, sin(turn) * far];
          m.solid.log([0, y - 0.12, 0], at, 0.04, 0x8f6148, { r2: 0.025, sides: 4 });
          clump(m, at, 0.27, 0.17, greens.teal, seed * 9 + i + y, 16, 0.15);
        }
    },
  },
  cycad: {
    aspect: 0.8,
    make: (m, seed) => {
      m.solid.lathe([[0.2, 0], [0.25, 0.16], [0.2, 0.34], [0.07, 0.4]], (i, k) => ((i + k) % 2 ? 0x6d5136 : 0x8a6945), 9);
      for (let i = 0; i < 11; i++) frond(m, [0, 0.36, 0], (i / 11) * 2 * PI + seed, 0.95, 0.15, { rise: 0.75, droop: 0.85, steps: 8, gap: 0.7, color: greens.teal });
      m.solid.lathe([[0.09, 0.36], [0.11, 0.48], [0.07, 0.64], [0, 0.72]], (i, k) => ((i + k) % 2 ? 0xe58a32 : 0xf3ab45), 7);
    },
  },
  burnt: { aspect: 2.4, dark: 0.7, make: (m, seed) => {
    const bark = (t: number, k: number) => ((Math.round(t * 16) + Math.round(k * 6)) % 4 ? 0x3a3136 : 0x54474a);
    m.solid.bend([[0, 0, 0], [0.06, 0.9, 0], [-0.04, 2.1, 0.03]], (t) => mix(0.15, 0.03, t), bark, 7);
    buttress(m, 5, 0.3, 0.35, 0x3a3136, seed);
    for (let i = 0; i < 8; i++) {
      const [a, y] = [i * 2.4 + seed, 0.75 + i * 0.16];
      const l = 0.75 - i * 0.065;
      const mid: T3 = [cos(a) * l * 0.55, y + 0.12, sin(a) * l * 0.55];
      const tip: T3 = [cos(a) * l, y + 0.42, sin(a) * l];
      m.solid.bend([[0, y, 0], mid, tip], (t) => mix(0.05, 0.012, t), bark, 5);
      m.solid.log(mid, [mid[0] + cos(a + 1) * 0.2, mid[1] + 0.26, mid[2] + sin(a + 1) * 0.2], 0.02, 0x3a3136, { r2: 0.006, sides: 4 });
      if (rand(i, 3, seed) > 0.45) m.solid.ball(tip, 0.03, 0xff7a2a, [1, 1, 1], 0);
    }
  } },
  ice: { aspect: 1.5, dark: 0.85, make: (m, seed) => {
    const tint = [0x8fd3ee, 0xb9e8f7, 0x6fbde2, 0xdff6fd];
    for (let i = 0; i < 8; i++) {
      const [a, far] = [i * 2.4 + seed, i === 0 ? 0 : 0.28 + rand(i, 1, seed) * 0.4];
      const h = i === 0 ? 1.5 : 0.45 + rand(i, 2, seed) * 0.7;
      m.solid.cone([cos(a) * far, 0, sin(a) * far], 0.13 + h * 0.13, h, tint[i % 4] as number, [sin(a) * far * 0.5, 0, -cos(a) * far * 0.5], 5);
    }
  } },
  basalt: { aspect: 1.1, dark: 0.55, make: (m, seed) => {
    for (let i = 0; i < 13; i++) {
      const [a, far] = [i * 2.4 + seed, 0.215 * Math.sqrt(i)];
      const h = Math.max(0.18, 1.1 - far * 0.95 + (rand(i, 1, seed) - 0.5) * 0.5);
      m.solid.log([cos(a) * far, 0, sin(a) * far], [cos(a) * far, h, sin(a) * far], 0.18, i % 3 ? 0x4b4550 : 0x5d5560, { sides: 6, cap: i % 2 ? 0x847b86 : 0x716873 });
    }
  } },
  glowcap: { aspect: 1.35, dark: 0.75, make: (m, seed) => {
    const [cap, rim, spot] = [[0x7a3fd0, 0xb58bff, 0xe8d4ff], [0x1690a8, 0x63f0e0, 0xd6fff4], [0xc03a90, 0xff8ed0, 0xffe0f2]][seed % 3] as [number, number, number];
    const one = (x: number, z: number, h: number, r: number) => {
      m.solid.bend([[x, 0, z], [x + 0.05 * h, h * 0.5, z], [x, h, z]], (t) => mix(0.11, 0.06, t) * (0.4 + h * 0.5), (t) => (t > 0.75 ? rim : 0xb9c4e8), 7);
      m.solid.lathe([[r * 0.2, 0], [r, -0.02], [r * 0.92, r * 0.28], [r * 0.6, r * 0.55], [0, r * 0.68]].map(([a, b]) => [a as number, (b as number) + h]), (i, k) => (i === 0 ? spot : i === 1 ? rim : (k + i) % 3 ? cap : rim), 12);
      for (let i = 0; i < 9; i++) {
        const a = PI / 4 + (rand(i, 1, seed) - 0.5) * 3;
        const f = 0.25 + rand(i, 2, seed) * 0.55;
        m.solid.ball([x + sin(a) * r * f, h + r * 0.68 * Math.sqrt(1 - f * f) - 0.01, z + cos(a) * r * f], r * (0.06 + rand(i, 3, seed) * 0.07), spot, [1, 0.6, 1], 0);
      }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; m.solid.log([x + cos(a) * r * 0.86, h, z + sin(a) * r * 0.86], [x + cos(a) * r * 0.86, h - 0.12 - rand(i, 7, seed) * 0.14, z + sin(a) * r * 0.86], 0.011, rim, { sides: 3 }); }
    };
    one(0, 0, 1.15, 0.72); one(0.5, 0.42, 0.55, 0.34); one(-0.42, 0.45, 0.36, 0.24);
  } },
  glowfern: { aspect: 0.7, make: (m, seed) => {
    const g = seed % 2 ? ([0x176a78, 0x1fa3a8, 0x3fe0d0, 0xb0fff0] as const) : ([0x43308a, 0x6b4fd0, 0x9d84ff, 0xe0d4ff] as const);
    for (let i = 0; i < 8; i++) frond(m, [0, 0.02, 0], (i / 8) * 2 * PI + seed, 0.95, 0.16, { rise: 1.1 - (i % 2) * 0.35, droop: 0.95, steps: 7, gap: 0.6, color: g });
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + seed; m.solid.log([0, 0, 0], [cos(a) * 0.25, 0.85, sin(a) * 0.25], 0.012, 0x3f7f9a, { sides: 3 }); m.solid.ball([cos(a) * 0.25, 0.88, sin(a) * 0.25], 0.06, 0xf6ffc0, [1, 1, 1], 0); }
  } },
  crystal: { aspect: 1.4, dark: 0.9, make: (m, seed) => {
    const tint = seed % 2 ? [0x3fb9da, 0x9fefff, 0xe6ffff] : [0x8a5be0, 0xc3a0ff, 0xf2e6ff];
    for (let i = 0; i < 7; i++) {
      const [a, far] = [i * 2.4 + seed, i === 0 ? 0 : 0.25 + rand(i, 1, seed) * 0.25];
      const h = i === 0 ? 1.35 : 0.4 + rand(i, 2, seed) * 0.6;
      const r = 0.09 + h * 0.08;
      const at: T3 = [cos(a) * far, 0, sin(a) * far];
      const top: T3 = [cos(a) * far * 1.9, h * 0.8, sin(a) * far * 1.9];
      m.solid.log(at, top, r, tint[i % 2] as number, { sides: 6, r2: r * 0.92 });
      m.solid.log(top, [top[0] + cos(a) * far * 0.2, h, top[2] + sin(a) * far * 0.2], r * 0.92, tint[2] as number, { sides: 6, r2: 0.005 });
    }
  } },
  drygrass: { aspect: 0.8, dark: 0.7, make: (m, seed) => {
    const g = [0xb8842f, 0xd9a945, 0xeccb6b, 0xf6e29a] as const;
    for (let i = 0; i < 34; i++) {
      const [a, far, h] = [i * 2.4 + seed, 0.1 * Math.sqrt(i), 0.5 + rand(i, 1, seed) * 0.5];
      const [x, z] = [cos(a) * far, sin(a) * far];
      m.tri([x - 0.03, 0, z + 0.03], [x + 0.03, 0, z - 0.03], [x * 1.7, h, z * 1.7], g[i % 4] as number);
    }
  } },
  snowrock: { aspect: 0.9, dark: 0.75, make: (m, seed) => {
    m.solid.rock([0, 0.25, 0], 0.62, 0x8d8791, { seed: seed + 3, flat: 1 });
    m.solid.rock([0.6, 0.1, 0.3], 0.28, 0xa39ca6, { seed: seed + 5 });
  } },
  obsidian: { aspect: 1, dark: 0.7, make: (m, seed) => {
    m.solid.rock([0, 0.28, 0], 0.6, 0x39333f, { seed: seed + 3, flat: 1.1, rough: 0.42 });
    m.solid.rock([0.55, 0.12, 0.35], 0.3, 0x4b4350, { seed: seed + 5, rough: 0.4 });
    m.solid.rock([-0.4, 0.1, 0.55], 0.24, 0x2e2934, { seed: seed + 6, rough: 0.4 });
  } },
  vent: { aspect: 0.9, dark: 0.7, make: (m, seed) => {
    m.solid.lathe([[0.75, 0], [0.5, 0.3], [0.3, 0.62], [0.2, 0.64], [0.14, 0.5]], (i, k) => (i > 2 ? 0xff7a2a : (i + k) % 3 ? 0x4b4148 : 0x63555c), 9);
    m.solid.disc([0, 0.52, 0], 0.17, 0xffc13a, 9);
    m.solid.rock([0.7, 0.08, 0.3], 0.2, 0x4b4148, { seed });
  } },
  horsetail: {
    aspect: 1.9,
    make: (m, seed) => {
      for (let i = 0; i < 7; i++) {
        const [turn, far] = [i * 2.4 + seed, 0.12 * Math.sqrt(i) * 1.6];
        const [x, z] = [cos(turn) * far, sin(turn) * far];
        const h = 1.0 + rand(i, 1, seed) * 0.85;
        const n = 6;
        for (let k = 0; k < n; k++) {
          const [y0, y1] = [(h * k) / n, (h * (k + 1)) / n];
          m.solid.log([x, y0, z], [x, y1 - 0.015, z], 0.036 - k * 0.003, k % 2 ? 0x6fa650 : 0x86bb5c, { sides: 5 });
          if (k > 1) for (let q = 0; q < 6; q++) {
            const a = (q / 6) * 2 * PI + k;
            const len = 0.27 * (1.2 - k / n);
            m.tri([x - sin(a) * 0.015, y0, z + cos(a) * 0.015], [x + sin(a) * 0.015, y0, z - cos(a) * 0.015], [x + cos(a) * len, y0 + len * 0.75, z + sin(a) * len], q % 2 ? 0x9dcc62 : 0x74b04f);
          }
        }
        m.solid.cone([x, h, z], 0.035, 0.13, 0xc9a35a, undefined, 5);
      }
    },
  },
  bigleaf: {
    aspect: 0.95,
    make: (m, seed) => {
      for (let i = 0; i < 9; i++) {
        const turn = i * 2.4 + seed;
        const [c, s] = [cos(turn), sin(turn)];
        const [r, h] = [i < 5 ? 0.95 : 0.55, i < 5 ? 0.42 : 0.85];
        const w = 0.21;
        const g = [0x3fa062, 0x2f8a55, 0x5cc07a][i % 3] as number;
        const rib = (t: number, y: number, side = 0): T3 => [c * r * t - s * side, y * h, s * r * t + c * side];
        const pts = [rib(0.12, 0.25), rib(0.5, 1), rib(0.8, 1.0), rib(1, 0.68)] as const;
        for (const q of [-1, 1]) {
          const [e1, e2] = [rib(0.42, 0.83, q * w), rib(0.78, 0.8, q * w * 0.85)];
          const col = q > 0 ? g : (g & 0xfefefe) - 0x0a100c;
          m.tri(pts[0], pts[1], e1, col).tri(pts[1], pts[2], e2, col).tri(pts[1], e2, e1, col).tri(pts[2], pts[3], e2, col);
        }
      }
      m.solid.cone([0, 0.3, 0], 0.07, 0.6, 0xf2a63c, undefined, 5).cone([0.05, 0.3, 0.05], 0.05, 0.42, 0xe8623d, [0.3, 0, -0.3], 5);
    },
  },
  fern: {
    aspect: 0.65,
    make: (m, seed) => {
      for (let i = 0; i < 9; i++) frond(m, [0, 0.02, 0], (i / 9) * 2 * PI + seed, 0.95, 0.19, { rise: 1.1 - (i % 2) * 0.35, droop: 0.95, steps: 7, gap: 0.72, color: i % 2 ? greens.fresh : greens.deep });
    },
  },
  shrub: {
    aspect: 0.8,
    dark: 0.5,
    make: (m, seed) => {
      for (const [i, [x, y, z, r]] of ([[-0.2, 0.36, -0.2, 0.5], [0.42, 0.28, 0, 0.42], [-0.12, 0.25, 0.45, 0.42]] as const).entries()) {
        clump(m, [x, y, z], r, r * 0.85, seed % 2 ? greens.deep : greens.fresh, seed * 5 + i, 24, 0.2);
        for (let k = 0; k < 5; k++) {
          const t = PI / 4 + (rand(k, i, seed) - 0.5) * 2.4;
          const u = 0.3 + rand(k, i + 5, seed) * 0.9;
          m.solid.ball([x + sin(t) * cos(u) * r, y + sin(u) * r * 0.88, z + cos(t) * cos(u) * r], 0.055, [0xd63a4a, 0xf2a63c, 0xffffff][seed % 3] as number, [1, 1, 1], 0);
        }
      }
    },
  },
  flowers: {
    aspect: 0.9,
    make: (m, seed) => {
      const hue = [[0xe87ea6, 0xf9bfcb], [0xf0925a, 0xffc98a], [0xa77bd8, 0xd3b4f2], [0xf5c93b, 0xffe99a]][seed % 4] as [number, number];
      for (let i = 0; i < 6; i++) frond(m, [0, 0.02, 0], i * 1.05 + seed, 0.75, 0.17, { rise: 0.6, droop: 0.65, steps: 4, color: greens.deep });
      for (let i = 0; i < 7; i++) {
        const [t, far] = [i * 2.4 + seed, 0.18 * Math.sqrt(i) * 1.4];
        const [x, z, y] = [cos(t) * far, sin(t) * far, 0.9 - far * 0.65 + rand(i, 2, seed) * 0.12];
        m.solid.log([x * 0.4, 0, z * 0.4], [x, y, z], 0.014, 0x5c8f3e, { sides: 3 });
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * 2 * PI;
          const e: T3 = [x + cos(a) * 0.15, y + 0.06, z + sin(a) * 0.15];
          m.tri([x, y - 0.02, z], e, [x + cos(a + 1) * 0.09, y + 0.04, z + sin(a + 1) * 0.09], hue[k % 2] as number);
        }
        m.solid.ball([x, y + 0.03, z], 0.04, 0xffe07a, [1, 1, 1], 0);
      }
    },
  },
  mossrock: {
    aspect: 0.8,
    make: (m, seed) => {
      m.solid.rock([0, 0.25, 0], 0.62, 0x97928a, { seed: seed + 3, moss: 0.62, flat: 0.9 });
      m.solid.rock([0.62, 0.1, 0.28], 0.27, 0xa9a294, { seed: seed + 5, moss: 0.8 });
      m.solid.rock([-0.2, 0.08, 0.66], 0.22, 0x857f78, { seed: seed + 6, moss: 0.8 });
      for (let i = 0; i < 4; i++) frond(m, [0.35, 0.02, 0.55], i * 1.2, 0.4, 0.08, { rise: 1, droop: 0.9, steps: 4 });
    },
  },
  redrock: {
    aspect: 1,
    make: (m, seed) => {
      m.solid.rock([0, 0.35, 0], 0.62, 0xb98a68, { seed: seed + 3, flat: 1.15, moss: 0.9 });
      m.solid.rock([0.55, 0.12, 0.35], 0.32, 0xcaa07c, { seed: seed + 5 });
      m.solid.rock([-0.4, 0.1, 0.55], 0.25, 0xa87a5c, { seed: seed + 6 });
    },
  },
  fallen: {
    aspect: 0.55,
    make: (m, seed) => {
      m.solid.log([-0.9, 0.2, 0.25], [0.9, 0.2, -0.25], 0.2, 0x80573a, { cap: 0xdcb77e, sides: 8, r2: 0.17 });
      m.solid.box([1.1, 0.05, 0.2], [0, 0.385, 0], 0x7fa552, [0, 0.27, 0]);
      m.solid.log([0.2, 0.3, 0], [0.3, 0.55, 0.2], 0.05, 0x80573a, { sides: 5, cap: 0xdcb77e });
      mushrooms(m, [-0.35, 0.38, 0.12], 0.8, seed);
      mushrooms(m, [0.1, 0, 0.35], 1, seed + 1);
      frond(m, [-0.5, 0, 0.45], 1, 0.5, 0.1, { rise: 0.9, droop: 0.8, steps: 5 });
      frond(m, [-0.5, 0, 0.45], 2.4, 0.5, 0.1, { rise: 0.9, droop: 0.8, steps: 5 });
    },
  },
  shrooms: {
    aspect: 1.1,
    make: (m, seed) => {
      mushrooms(m, [0, 0, 0], 3.2, seed);
      mushrooms(m, [0.5, 0, 0.3], 1.9, seed + 2);
      mushrooms(m, [-0.35, 0, 0.5], 1.5, seed + 1);
    },
  },
};

function mushrooms(m: Model, [x, y, z]: T3, size: number, seed: number): void {
  const color = [0xd9553f, 0xe08a3e, 0xb65aa0][seed % 3] as number;
  const [h, r] = [0.2 * size, 0.12 * size];
  m.solid.log([x, y, z], [x + 0.02 * size, y + h, z], 0.035 * size, 0xf0e4c8, { sides: 6 });
  m.solid.ball([x + 0.02 * size, y + h, z], r, color, [1, 0.6, 1]);
  for (let i = 0; i < 4; i++) m.solid.ball([x + 0.02 * size + sin(i * 0.8) * r * 0.6, y + h + r * 0.42, z + cos(i * 0.8) * r * 0.6], 0.02 * size, 0xfff3dc, [1, 0.6, 1], 0);
}

const VARIANTS = 3;
/** What lies on a world's plants, rocks and huts. */
export type Dress = 'none' | 'snow' | 'ash' | 'dry';
const [SNOW, SHADE_SNOW, ASH] = [new Color(0xf6fbff), new Color(0xb9d2ea), new Color(0x8b8288)];
/** Changes coloured facets in place: snow and ash settle on what looks up. */
export function dressUp(f: { positions: ArrayLike<number>; colors: { [i: number]: number; length: number } }, dress: Dress, amount = 1): void {
  if (dress === 'none') return;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < f.positions.length; i += 9) {
    a.fromArray(f.positions as number[], i); b.fromArray(f.positions as number[], i + 3); c.fromArray(f.positions as number[], i + 6);
    const n = b.sub(a).cross(c.sub(a)).normalize();
    const lies = Math.min(1, Math.max(0, (Math.abs(n.y) - 0.3) / 0.25)) * amount;
    for (let k = 0; k < 9; k += 3) {
      const col = new Color(f.colors[i + k] as number, f.colors[i + k + 1] as number, f.colors[i + k + 2] as number);
      const grey = (col.r + col.g + col.b) / 3;
      if (dress === 'snow') { if (amount === 1) col.lerp(new Color(grey * 0.7, grey * 0.95, grey * 1.1), 0.3); if (amount < 1 ? n.y > 0.55 && rand(i, 2, 5) < amount : rand(i, 2, 5) < 0.62) col.lerp(rand(i, 1, 5) > 0.35 ? SNOW : SHADE_SNOW, Math.min(1, lies / amount) * 0.9); }
      else if (dress === 'ash') { col.lerp(new Color(grey, grey * 0.88, grey * 0.9), 0.62 * amount).multiplyScalar(1 - 0.32 * amount); col.lerp(ASH, lies * 0.4); }
      else { col.lerp(new Color(grey * 1.55, grey * 1.05, grey * 0.5), 0.4 * amount); }
      f.colors[i + k] = col.r; f.colors[i + k + 1] = col.g; f.colors[i + k + 2] = col.b;
    }
  }
}
const baked = new Map<string, Facets>();
export function plantShape(kind: Kind, variant: number, dress: Dress = 'none'): Facets {
  const key = `${kind}${variant % VARIANTS}${dress}`;
  let facets = baked.get(key);
  if (!facets) {
    const m = new Model();
    const { aspect, make, dark } = species[kind];
    make(m, (variant % VARIANTS) + 1);
    facets = m.bake(aspect, 1, dark);
    dressUp(facets, dress);
    baked.set(key, facets);
  }
  return facets;
}
