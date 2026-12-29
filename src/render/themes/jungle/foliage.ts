import { BufferGeometry, Color, IcosahedronGeometry, Vector3 } from 'three';
import type { Facets } from '../../bake';
import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import { bakeLight, GAME_CAMERA_OFFSET } from '../../stage';
import { Kit } from '../../towers/kit';

/** Four tones of one colour, from dark to bright. */
export type Tones = readonly [number, number, number, number];

export const tones = {
  deep: [0x23602f, 0x34803a, 0x4b9a42, 0x74b651],
  fresh: [0x2f7434, 0x4a953d, 0x67ae46, 0x98c95a],
  olive: [0x4a6b2c, 0x6b8a36, 0x8da644, 0xb7c25c],
  gold: [0x8a6a26, 0xb08a30, 0xcfa53e, 0xeccb62],
  blossom: [0x9a5068, 0xc47488, 0xdd9aa6, 0xf3c9cb],
} as const satisfies Record<string, Tones>;

interface Leaf {
  readonly corners: readonly [Vector3, Vector3, Vector3];
  readonly color: number;
}

const { PI, cos, sin } = Math;
const UP = new Vector3(0, 1, 0);
const TO_CAMERA = GAME_CAMERA_OFFSET.clone().normalize();
/** The turn around the middle that faces the camera. */
export const TO_FRONT = PI / 4;

/** How to build one kind of plant. */
export interface Species {
  /** How much light is left at the foot, from 0 to 1. */
  readonly dark: number;
  /** How much of its colour it shows without any light, from 0 to 1. */
  readonly glow?: number;
  /** Each seed gives another shape. */
  readonly grow: (plant: Foliage, seed: number) => void;
}

/** Collects a plant's wood, and its leaves, which are as thin as paper and seen from both sides. */
export class Foliage {
  readonly solid = new Kit();
  private readonly leaves: Leaf[] = [];

  leaf(a: Vector3, b: Vector3, c: Vector3, color: number): this {
    this.leaves.push({ corners: [a, b, c], color });
    return this;
  }

  /** A rough ball of leaves, dark below and bright on top, with single leaves standing out. */
  clump(
    [x, y, z]: Triple,
    radius: number,
    tall: number,
    [darkest, dark, light, brightest]: Tones,
    seed: number,
    { count = 26, size = 0.17 } = {},
  ): this {
    const ball = new IcosahedronGeometry(1, 1).getAttribute('position');
    const corners = Array.from({ length: ball.count }, (_, i) => {
      const v = new Vector3().fromBufferAttribute(ball, i);
      const key = Math.round(v.x * 40) * 31 + Math.round(v.y * 40) * 977;
      const grow = 0.86 + 0.26 * rand(key, Math.round(v.z * 40), seed);
      // Flat below, like a canopy.
      const high = v.y < 0 ? v.y * 0.55 : v.y;
      return new Vector3(x + v.x * grow * radius, y + high * grow * tall, z + v.z * grow * radius);
    });
    for (let i = 0; i < corners.length; i += 3) {
      const facet = corners.slice(i, i + 3) as [Vector3, Vector3, Vector3];
      const [a, b, c] = facet;
      const level = ((a.y + b.y + c.y) / 3 - y) / tall + (rand(i, 3, seed) - 0.5) * 0.35;
      const color = level < -0.15 ? darkest : level < 0.45 ? dark : light;
      this.solid.add(new BufferGeometry().setFromPoints(facet), color);
    }

    for (let i = 0; i < count; i++) {
      // Only on the side that the camera sees.
      const turn = TO_FRONT + (rand(i, 1, seed) - 0.5) * PI * 1.7;
      const lift = -0.15 + rand(i, 2, seed) * 1.5;
      const out = new Vector3(sin(turn) * cos(lift), sin(lift), cos(turn) * cos(lift));
      const root = new Vector3(radius, tall, radius).multiplyScalar(0.93).multiply(out);
      root.add(new Vector3(x, y, z));
      const along = new Vector3(out.x, -0.55, out.z).normalize().multiplyScalar(0.8);
      along.addScaledVector(out, 0.55).normalize();
      const side = new Vector3().crossVectors(along, out).normalize();
      const length = size * (0.75 + 0.6 * rand(i, 4, seed));
      const tip = root.clone().addScaledVector(along, length);
      const edge = (aside: number) =>
        root
          .clone()
          .addScaledVector(along, length / 2)
          .addScaledVector(side, aside * length);
      const onTop = out.y > 0.35;
      this.leaf(root, edge(-0.3), tip, onTop ? brightest : light);
      this.leaf(root, tip, edge(0.3), onTop ? light : dark);
    }
    return this;
  }

  /** An arching leaf with a saw-like edge, as on palms and tree ferns. `turn` is in radians. */
  frond(
    [x, y, z]: Triple,
    turn: number,
    length: number,
    width: number,
    colors: Tones,
    { rise = 0.5, droop = 0.95, steps = 7, gap = 0.62 } = {},
  ): this {
    const [c, s] = [cos(turn), sin(turn)];
    const point = (t: number, aside = 0, drop = 0) => {
      const out = length * (t - 0.12 * t * t);
      const high = y + length * (rise * t - droop * t * t) - drop;
      return new Vector3(x + c * out - s * aside, high, z + s * out + c * aside);
    };
    for (let i = 0; i < steps; i++) {
      const [from, to] = [i / steps, (i + gap + 0.3) / steps];
      const wide = width * sin(PI * Math.min(1, 0.16 + (0.8 * (i + 0.5)) / steps)) ** 0.8;
      const tip = Math.min(1.04, to + 0.7 / steps);
      const [, dark, light, brightest] = colors;
      const [left, right] = i % 2 ? [dark, light] : [light, brightest];
      for (const [side, color] of [
        [-1, left],
        [1, right],
      ] as const) {
        const end = point(tip, side * wide, wide * 0.42);
        this.leaf(point(from), point(Math.min(1, to)), end, color);
      }
    }
    return this;
  }

  /**
   * One shape 1 high that reaches 1 from the middle, whose colours already contain the light. Facets that
   * the game's camera never sees are left out, unless it is `whole`. `dark` is how much light is left at the bottom.
   * Without `fitted` it keeps its size. `glow` is how much of its colour shows without any light.
   */
  bake(dark: number, whole = false, fitted = true, glow = 0): Facets {
    const shape = this.solid.build();
    const [position, color] = [shape.getAttribute('position'), shape.getAttribute('color')];
    const facets: { corners: Leaf['corners']; tint: Color; normal: Vector3 }[] = [];
    for (let i = 0; i < position.count; i += 3) {
      const corner = (offset: number) => new Vector3().fromBufferAttribute(position, i + offset);
      const corners = [corner(0), corner(1), corner(2)] as const;
      const normal = normalOf(corners);
      if (!whole && normal.dot(TO_CAMERA) < 0) continue;
      facets.push({ corners, normal, tint: new Color().fromBufferAttribute(color, i) });
    }
    for (const [i, leaf] of this.leaves.entries()) {
      const [a, b, c] = leaf.corners;
      const away = normalOf(leaf.corners).dot(TO_CAMERA) < 0;
      const corners = away ? ([a, c, b] as const) : leaf.corners;
      // Light falls through leaves, so they differ less than wood does.
      const normal = normalOf(corners).lerp(UP, 0.45).normalize();
      const tint = new Color(leaf.color).multiplyScalar(0.95 + 0.1 * rand(i, 5, 17));
      facets.push({ corners, normal, tint });
      if (whole) facets.push({ corners: [corners[0], corners[2], corners[1]], normal, tint });
    }

    const all = facets.flatMap(({ corners }) => corners);
    const height = Math.max(...all.map(({ y }) => y));
    const radius = Math.max(...all.map(({ x, z }) => Math.hypot(x, z)));
    const [wide, high] = fitted ? [radius, height] : [1, 1];
    const positions: number[] = [];
    const colors: number[] = [];
    for (const { corners, tint, normal } of facets) {
      const middle = corners.reduce((sum, { y }) => sum + y, 0) / 3 / height;
      const light = bakeLight(tint, normal);
      light.multiplyScalar(mix(dark, 1.08, Math.min(1, Math.max(0, middle))));
      if (glow > 0) light.lerp(tint, glow);
      for (const { x, y, z } of corners) {
        positions.push(x / wide, y / high, z / wide);
        colors.push(light.r, light.g, light.b);
      }
    }
    return { positions, colors };
  }
}

function normalOf([a, b, c]: Leaf['corners']): Vector3 {
  return b.clone().sub(a).cross(c.clone().sub(a)).normalize();
}
