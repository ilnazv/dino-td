// Throwaway prototype: cliffs, water, bones and other sights around the map.
import { mix, rand } from '../../../noise';
import { frond, greens, type Model, type T3 } from './flora';

const { PI, cos, sin } = Math;

/** A flat-topped rock in layers, with grass on top that hangs over the edge. */
export function mesa(
  m: Model,
  x: number,
  z: number,
  r: number,
  h: number,
  seed: number,
  layers: readonly number[] = [0x8f8a80, 0xa39c8f, 0x868177, 0xada698],
  grass: readonly [number, number] = [0x7fb04c, 0x9cc75a],
  y0 = 0,
): void {
  const n = 11;
  const shape = Array.from({ length: n }, (_, i) => 0.8 + rand(i, 1, seed) * 0.34);
  const ring = (y: number, grow: number): T3[] =>
    shape.map((s, i) => {
      const a = (i / n) * 2 * PI;
      return [x + cos(a) * r * s * grow, y, z + sin(a) * r * s * grow];
    });
  const steps = Math.max(2, Math.round(h / 0.42));
  let below = ring(y0, 1.1);
  for (let k = 0; k < steps; k++) {
    const [y, t] = [y0 + (h * (k + 1)) / steps, (k + 1) / steps];
    const grow = 1.1 - 0.16 * t;
    const face = ring(y, grow + (rand(k, 4, seed) - 0.5) * 0.09);
    const ledge = ring(y + 0.02, grow - 0.05);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const color = layers[(k + (rand(i, k, seed) > 0.8 ? 1 : 0)) % layers.length] as number;
      const [a, b, c, d] = [below[i], face[i], face[j], below[j]] as [T3, T3, T3, T3];
      m.quad(a, b, c, d, color);
      m.quad(face[i] as T3, ledge[i] as T3, ledge[j] as T3, face[j] as T3, layers[(k + 1) % layers.length] as number);
    }
    below = ledge;
  }
  const top = y0 + h;
  const [edge, inner] = [ring(top + 0.07, 1.02), ring(top + 0.1, 0.55)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [a, b, c, d] = [edge[i], inner[i], inner[j], edge[j]] as [T3, T3, T3, T3];
    m.quad(a, b, c, d, grass[i % 2] as number);
    m.tri(b, [x, top + 0.12, z], c, grass[1]);
    for (let q = 0; q < 4; q++) {
      const at = (t: number): T3 => [mix(a[0], d[0], t), a[1], mix(a[2], d[2], t)];
      const tip = at((q + 0.5) / 4);
      m.tri(at(q / 4), [tip[0], tip[1] - 0.14 - rand(i, q, seed) * 0.2, tip[2]], at((q + 1) / 4), grass[q % 2] as number);
    }
  }
}

/** Water falling down a cliff towards +x or +z, with foam where it lands. */
export function waterfall(m: Model, x: number, z: number, h: number, w: number, towardsX: boolean): void {
  const p = (out: number, y: number, side: number): T3 => (towardsX ? [x + out, y, z + side] : [x + side, y, z + out]);
  const line = [[-0.8, h], [0, h + 0.02], [0.16, h * 0.82], [0.24, h * 0.45], [0.3, 0.05]] as const;
  const blues = [0x5fbccb, 0x8fd8df, 0xd9f6f6, 0x74cbd6, 0xb5e8ec];
  for (let i = 0; i + 1 < line.length; i++) {
    const [[o0, y0], [o1, y1]] = [line[i], line[i + 1]] as [readonly [number, number], readonly [number, number]];
    for (let k = 0; k < 6; k++) {
      const [s0, s1] = [(k / 6 - 0.5) * w, ((k + 1) / 6 - 0.5) * w];
      m.quad(p(o0, y0, s0), p(o1, y1, s0), p(o1, y1, s1), p(o0, y0, s1), blues[(k * 2 + (rand(i, k, 3) > 0.6 ? 1 : 0)) % 5] as number, true);
    }
  }
  for (let i = 0; i < 12; i++)
    m.solid.ball(p(0.35 + rand(i, 1, 7) * 0.35, 0.05, (rand(i, 2, 7) - 0.5) * w * 1.25), 0.1 + rand(i, 3, 7) * 0.09, i % 3 ? 0xf4fdfd : 0xc8eef0, [1, 0.8, 1], 0);
}

/** The ribs, spine and skull of a giant, lying along `turn`. */
export function giantBones(m: Model, x: number, z: number, size: number, turn: number): void {
  const [c, s] = [cos(turn), sin(turn)];
  const p = (a: number, y: number, b: number): T3 => [x + (a * c - b * s) * size, y * size, z + (a * s + b * c) * size];
  const [bone, old] = [0xf3ead2, 0xdccfae];
  const spine: T3[] = [p(-2.6, 0.03, 0.3), p(-1.7, 0.35, 0), p(-0.6, 0.95, 0), p(0.5, 0.95, 0), p(1.3, 0.45, 0), p(1.8, 0.25, 0)];
  m.solid.bend(spine, (t) => size * 0.09 * sin(PI * (0.08 + 0.85 * t)) + 0.02, (t) => (Math.round(t * 30) % 2 ? bone : old), 6);
  for (let i = 0; i < 7; i++) {
    const a = -1.3 + i * 0.36;
    const h = 0.95 - Math.abs(i - 3) * 0.1;
    for (const q of [-1, 1])
      m.solid.bend([p(a, h - 0.05, 0), p(a - 0.05, h * 0.86, q * 0.5), p(a, h * 0.35, q * 0.68), p(a + 0.06, 0, q * 0.45)], (t) => size * mix(0.055, 0.025, t), i % 2 ? bone : old, 5);
    m.solid.cone(p(a, h + 0.04, 0), size * 0.05, size * 0.22, old, undefined, 4);
  }
  // Skull.
  m.solid.ball(p(2.25, 0.3, 0), size * 0.36, bone, [1.1, 0.85, 0.85]);
  m.solid.ball(p(2.62, 0.2, 0), size * 0.25, bone, [1.25, 0.7, 0.9]);
  for (const q of [-1, 1]) m.solid.ball(p(2.36, 0.4, q * 0.2), size * 0.1, 0x3b2a20);
  for (let i = 0; i < 5; i++) for (const q of [-1, 1]) m.solid.cone(p(2.45 + i * 0.09, 0.1, q * 0.18), size * 0.03, size * 0.12, 0xffffff, [PI, 0, 0], 4);
  frond(m, p(-0.3, 0, 0.7), 1, 0.7, 0.14, { rise: 1, droop: 0.9 });
  frond(m, p(-0.3, 0, 0.7), 2.3, 0.7, 0.14, { rise: 1, droop: 0.9 });
}

/** A gentle long-necked dino. It only stands there. */
export function longNeck(m: Model, x: number, z: number, size: number, turn: number): void {
  const [c, s] = [cos(turn), sin(turn)];
  const p = (a: number, y: number, b: number): T3 => [x + (a * c - b * s) * size, y * size, z + (a * s + b * c) * size];
  const [skin, dark, belly, spot] = [0x5f9db0, 0x467f95, 0xd9d8b0, 0x3a6c84];
  const paint = (t: number, k: number) => {
    const down = Math.abs(((k + 0.25) % 1) - 0.5) < 0.14;
    return down ? belly : Math.round(t * 24) % 4 === 0 ? spot : k > 0.5 ? skin : dark;
  };
  const line: T3[] = [p(-2.9, 0.25, 0.6), p(-2, 0.55, 0.25), p(-1.1, 1, 0), p(-0.2, 1.22, 0), p(0.6, 1.25, 0), p(1.15, 1.75, 0), p(1.45, 2.5, 0), p(1.75, 3.05, 0)];
  const fat = [0.03, 0.12, 0.34, 0.56, 0.5, 0.26, 0.17, 0.13];
  m.solid.bend(line, (t) => {
    const i = Math.min(6, Math.floor(t * 7));
    return size * mix(fat[i] as number, fat[i + 1] as number, t * 7 - i);
  }, paint, 10);
  for (const [a, b] of [[-0.65, 0.3], [-0.65, -0.3], [0.5, 0.28], [0.5, -0.28]] as const) {
    m.solid.log(p(a, 0, b), p(a, 0.95, b * 0.9), size * 0.17, b > 0 ? skin : dark, { r2: size * 0.2, sides: 8 });
    for (let i = 0; i < 3; i++) m.solid.ball(p(a + 0.15, 0.05, b + (i - 1) * 0.09), size * 0.055, belly, [1, 1, 1], 0);
  }
  m.solid.ball(p(1.9, 3.1, 0), size * 0.2, skin, [1.2, 0.85, 0.95]);
  m.solid.ball(p(2.13, 3.02, 0), size * 0.15, belly, [1.25, 0.7, 1]);
  for (const q of [-1, 1]) {
    m.solid.ball(p(1.98, 3.19, q * 0.15), size * 0.062, 0xffd84a);
    m.solid.ball(p(2.02, 3.2, q * 0.185), size * 0.036, 0x15100f);
  }
  // A mouthful of leaves.
  frond(m, p(2.25, 2.98, 0), turn + 0.9, size * 0.5, size * 0.1, { rise: 0.1, droop: 0.8, steps: 5, color: greens.fresh });
}

/** Warm water in steps of pale stone. */
export function hotSpring(m: Model, x: number, z: number, r: number, seed: number): void {
  const n = 26;
  const ring = (grow: number, y: number, salt = 0): T3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * PI;
      const wave = 0.08 * sin(a * 2 + seed) + 0.06 * sin(a * 3 + seed * 2.3) + 0.03 * sin(a * 7 + salt);
      const out = r * grow * (0.95 + wave + rand(i, salt, seed) * 0.05);
      return [x + cos(a) * out, y, z + sin(a) * out];
    });
  const rings: [T3[], number][] = [
    [ring(1.22, 0.01), 0xe9d9b8], [ring(1.1, 0.14), 0xf7ecd2], [ring(1, 0.14), 0xe8963e],
    [ring(0.93, 0.09), 0xf2c351], [ring(0.8, 0.09), 0x7fcf9f], [ring(0.64, 0.09), 0x3fb6bd], [ring(0.36, 0.09), 0x1f8fae],
  ];
  for (let i = 0; i < 9; i++) {
    const a = rand(i, 1, seed + 50) * 2 * PI;
    m.solid.rock([x + cos(a) * r * 1.22, 0.03, z + sin(a) * r * 1.22], 0.09 + rand(i, 2, seed) * 0.14, i % 2 ? 0xcaa07c : 0xe3cfa8, { seed: i, flat: 0.7 });
  }
  for (let k = 0; k < rings.length; k++) {
    const [now, next] = [rings[k], rings[k + 1]] as [[T3[], number], [T3[], number] | undefined];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (next) m.quad(now[0][i] as T3, next[0][i] as T3, next[0][j] as T3, now[0][j] as T3, now[1]);
      else m.tri(now[0][i] as T3, [x, 0.09, z], now[0][j] as T3, now[1]);
    }
  }
}

export function reeds(m: Model, x: number, z: number, seed: number): void {
  for (let i = 0; i < 9; i++) {
    const [dx, dz] = [(rand(i, 1, seed) - 0.5) * 0.5, (rand(i, 2, seed) - 0.5) * 0.5];
    const h = 0.4 + rand(i, 3, seed) * 0.4;
    m.tri([x + dx - 0.025, 0, z + dz + 0.025], [x + dx + 0.025, 0, z + dz - 0.025], [x + dx + (rand(i, 4, seed) - 0.5) * 0.25, h, z + dz], i % 2 ? 0x79b356 : 0x5a9a48);
    if (i % 3 === 0) {
      m.solid.log([x + dx, 0, z + dz], [x + dx, h, z + dz], 0.01, 0x5a9a48, { sides: 3 });
      m.solid.log([x + dx, h, z + dz], [x + dx, h + 0.14, z + dz], 0.032, 0x7a4a2c, { sides: 5 });
    }
  }
}

export function lily(m: Model, x: number, z: number, r: number, seed: number): void {
  for (let i = 0; i < 7; i++) {
    const [a, b] = [i * 0.8 + seed, (i + 1) * 0.8 + seed];
    m.tri([x, 0.03, z], [x + cos(a) * r, 0.03, z + sin(a) * r], [x + cos(b) * r, 0.03, z + sin(b) * r], i % 2 ? 0x7fbf52 : 0x69ab49);
  }
  if (seed % 2) for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    m.tri([x, 0.05, z], [x + cos(a) * 0.12, 0.13, z + sin(a) * 0.12], [x + cos(a + 0.9) * 0.08, 0.1, z + sin(a + 0.9) * 0.08], i % 2 ? 0xf4a6c4 : 0xfbd3e0);
  }
}

/** A carved wooden pole with painted faces. */
export function totem(m: Model, x: number, z: number, h: number, seed: number): void {
  const k = m.solid;
  const n = 3;
  k.rock([x, 0.03, z], 0.24, 0x97928a, { seed, flat: 0.6, moss: 0.7 });
  for (let i = 0; i < n; i++) {
    const [y, c] = [(h * (i + 0.5)) / n, [0xd43a2a, 0x2f9fb8, 0xffd84a][(i + seed) % 3] as number];
    k.log([x, y - h / n / 2, z], [x, y + h / n / 2 - 0.03, z], 0.15, i % 2 ? 0x9b6a3d : 0x8a5a34, { sides: 8, cap: 0xdcb77e });
    k.ring([x, y + h / n / 2 - 0.03, z], 0.15, 0.025, c);
    const [d, e] = [0.115, 0.05];
    for (const q of [-1, 1]) {
      k.ball([x + d + q * e, y + 0.07, z + d - q * e], 0.042, 0xffffff, [1, 1, 1], 1);
      k.ball([x + d + q * e + 0.025, y + 0.07, z + d - q * e + 0.025], 0.022, 0x15100f, [1, 1, 1], 0);
    }
    k.box([0.05, 0.045, 0.15], [x + d, y - 0.06, z + d], 0xf3ead2, [0, PI / 4, 0]);
  }
  for (const q of [-1, 1]) k.leaf([x, h - 0.12, z], [x + q * 0.42, h + 0.12, z - q * 0.42], [0, 1, 0], 0.2, 0x2f9fb8, 0xffe6bd);
}
