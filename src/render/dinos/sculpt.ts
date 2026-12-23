import { BufferGeometry, Color, Float32BufferAttribute, Quaternion, Vector3 } from 'three';
import { rand } from '../noise';
import type { Triple } from './look';

/** A place along a round shape: x, y, half its height and half its width. */
export type Ring = readonly [number, number, number, number];
/** Short, as shapes are full of them. */
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const { PI, cos, sin, abs, sign } = Math;
const UP = v(0, 1, 0);

/** Collects coloured facets, in the coordinates of the whole dino. */
export class Sculpt {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];

  /** A facet that faces `outward`, whichever way round its corners are. */
  tri(a: Vector3, b: Vector3, c: Vector3, color: number, outward?: Vector3): this {
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    const [q, r] = outward && normal.dot(outward) < 0 ? [c, b] : [b, c];
    const shade = 0.95 + 0.1 * rand(this.positions.length, 3, 91);
    const { r: red, g, b: blue } = new Color(color).multiplyScalar(shade);
    for (const p of [a, q, r]) {
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(red, g, blue);
    }
    return this;
  }

  /** Adds a shape in one colour. */
  add(shape: BufferGeometry, color: number): this {
    const at = (shape.index ? shape.toNonIndexed() : shape).getAttribute('position');
    for (let i = 0; i < at.count; i += 3) {
      const corner = (k: number) => new Vector3().fromBufferAttribute(at, i + k);
      this.tri(corner(0), corner(1), corner(2), color);
    }
    return this;
  }

  /** A closed leaf shape: feathers, claws, plates. `side` is the direction of its width. */
  leaf(
    from: Vector3,
    to: Vector3,
    side: Vector3,
    width: number,
    color: number,
    tip = color,
    thick = 0.25,
    widest = 0.55,
  ): this {
    const along = to.clone().sub(from);
    const across = side.clone().addScaledVector(along, -side.dot(along) / along.lengthSq());
    across.normalize();
    const flat = along.clone().cross(across).normalize();
    const middle = from.clone().addScaledVector(along, widest);
    const [l, r] = [1, -1].map((s) => middle.clone().addScaledVector(across, (s * width) / 2));
    const [u, d] = [1, -1].map((s) =>
      middle.clone().addScaledVector(flat, (s * width * thick) / 2),
    );
    for (const a of [l, r] as Vector3[]) {
      for (const b of [u, d] as Vector3[]) {
        const out = a.clone().add(b).sub(middle).sub(middle);
        this.tri(from, a, b, color, out);
        this.tri(to, a, b, tip, out);
      }
    }
    return this;
  }

  /** A pyramid standing on a surface. */
  spike(at: Vector3, to: Vector3, width: number, color: number, tip = color, sides = 5): this {
    const along = to.clone().sub(at);
    const turn = new Quaternion().setFromUnitVectors(UP, along.clone().normalize());
    const ring = (i: number, share: number) => {
      const a = (i / sides) * 2 * PI;
      return v((cos(a) * width) / 2, 0, (sin(a) * width) / 2)
        .multiplyScalar(1 - share)
        .applyQuaternion(turn)
        .add(at)
        .addScaledVector(along, share);
    };
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [ring(i, 0), ring(i + 1, 0), ring(i, 0.6), ring(i + 1, 0.6)];
      const out = a.clone().add(b).multiplyScalar(0.5).sub(at);
      this.tri(a, b, c, color, out).tri(b, c, d, color, out).tri(c, d, to, tip, out);
    }
    return this;
  }

  /** Makes one shape of it, placed around a pivot. */
  build(pivot: Triple = [0, 0, 0]): BufferGeometry {
    const moved = this.positions.map((p, i) => p - (pivot[i % 3] ?? 0));
    return new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(moved, 3))
      .setAttribute('color', new Float32BufferAttribute(this.colors, 3));
  }
}

/**
 * A round shape along a line in the x-y plane, such as a body, a neck or a leg. Places on it have a
 * `t` from 0 to 1 along it and an angle around it, where 0 is the back and pi the belly.
 */
export class Tube {
  private readonly rings: readonly Ring[];
  private readonly flip: number;
  private readonly z: number;
  private readonly boxy: number;
  private readonly length: number;

  /** `boxy` below 1 makes it squarer. Set `backwards` if it runs towards -x. */
  constructor(rings: readonly Ring[], { backwards = false, z = 0, boxy = 1 } = {}) {
    this.rings = rings;
    this.flip = backwards ? -1 : 1;
    this.z = z;
    this.boxy = boxy;
    let length = 0;
    for (let i = 1; i < rings.length; i++) {
      const [a, b] = [rings[i - 1] as Ring, rings[i] as Ring];
      length += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    this.length = length;
  }

  /** The same shape a little thicker, to draw something over part of it. */
  thicker(by: number): Tube {
    const rings = this.rings.map(([x, y, high, wide]): Ring => [x, y, high + by, wide + by]);
    return new Tube(rings, { backwards: this.flip < 0, z: this.z, boxy: this.boxy });
  }

  /** A smooth curve through all rings. */
  private ring(t: number): Ring {
    const last = this.rings.length - 1;
    const at = Math.min(Math.max(t, 0), 1) * last;
    const i = Math.min(Math.floor(at), last - 1);
    const u = at - i;
    const get = (k: number) => this.rings[Math.min(Math.max(k, 0), last)] as Ring;
    const [p, a, b, q] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    return [0, 1, 2, 3].map((k) => {
      const [w, x, y, z] = [p[k], a[k], b[k], q[k]] as [number, number, number, number];
      const value =
        0.5 *
        (2 * x +
          (y - w) * u +
          (2 * w - 5 * x + 4 * y - z) * u * u +
          (3 * x - w - 3 * y + z) * u ** 3);
      return k > 1 ? Math.max(value, 0.001) : value;
    }) as unknown as Ring;
  }

  /** The middle, at some place along it. */
  centre(t: number): Vector3 {
    const [x, y] = this.ring(t);
    return v(x, y, this.z);
  }

  /** Its direction there. */
  along(t: number): Vector3 {
    return this.centre(Math.min(1, t + 0.02))
      .sub(this.centre(Math.max(0, t - 0.02)))
      .normalize();
  }

  /** Straight out of the surface. */
  out(t: number, angle: number): Vector3 {
    const { x, y } = this.along(t);
    return v(-y * this.flip, x * this.flip, 0)
      .multiplyScalar(cos(angle))
      .add(v(0, 0, sin(angle)));
  }

  /** A point on the surface, or `raise` above it. */
  at(t: number, angle: number, raise = 0): Vector3 {
    const [x, y, high, wide] = this.ring(t);
    const along = this.along(t);
    const bend = (value: number) => sign(value) * abs(value) ** this.boxy;
    const up = bend(cos(angle)) * (high + raise);
    return v(
      x - along.y * this.flip * up,
      y + along.x * this.flip * up,
      this.z + bend(sin(angle)) * (wide + raise),
    );
  }

  /** Draws it, or the part between two places. `paint` gets `t` and the angle, from 0 to pi. */
  skin(
    to: Sculpt,
    paint: number | ((t: number, angle: number) => number),
    { sides = 10, steps = 8, from = 0, until = 1 } = {},
  ): this {
    const color = (t: number, a: number) =>
      typeof paint === 'number' ? paint : paint(t, abs(a > PI ? a - 2 * PI : a));
    for (let i = 0; i < steps; i++) {
      const t0 = from + ((until - from) * i) / steps;
      const t1 = from + ((until - from) * (i + 1)) / steps;
      for (let k = 0; k < sides; k++) {
        const a0 = ((k - 0.5) / sides) * 2 * PI;
        const a1 = ((k + 0.5) / sides) * 2 * PI;
        const [p, q, r, s] = [this.at(t0, a0), this.at(t0, a1), this.at(t1, a0), this.at(t1, a1)];
        const middle = this.centre((t0 + t1) / 2);
        const out = p.clone().add(s).multiplyScalar(0.5).sub(middle);
        const c = color((t0 + t1) / 2, (a0 + a1) / 2);
        to.tri(p, q, r, c, out).tri(q, r, s, c, out);
        if (i === 0) to.tri(this.centre(from), p, q, c, this.along(from).negate());
        if (i === steps - 1) to.tri(this.centre(until), r, s, c, this.along(until));
      }
    }
    return this;
  }

  /** A band over the back that narrows to a point on both sides. */
  stripe(to: Sculpt, t: number, width: number, reach: number, color: number, middle = 0): this {
    const parts = 6;
    const edge = (k: number, s: number) => {
      const share = (2 * k) / parts - 1;
      const half = ((width / 2) * (1 - abs(share) ** 1.5)) / this.length;
      return this.at(t + s * half, middle + share * reach, 0.007);
    };
    for (let k = 0; k < parts; k++) {
      const out = this.out(t, middle + ((2 * k + 1) / parts - 1) * reach);
      const [a, b, c, d] = [edge(k, -1), edge(k, 1), edge(k + 1, -1), edge(k + 1, 1)];
      to.tri(a, b, c, color, out).tri(b, c, d, color, out);
    }
    return this;
  }

  /** A line along the surface, from one `t` to another, that narrows at both ends. */
  line(to: Sculpt, from: number, until: number, angle: number, width: number, color: number): this {
    const parts = 6;
    const [, , , wide] = this.ring((from + until) / 2);
    const edge = (k: number, s: number) => {
      const share = k / parts;
      const half = (width / 2 / wide) * sin(PI * share) ** 0.6;
      return this.at(from + (until - from) * share, angle + s * half, 0.007);
    };
    for (let k = 0; k < parts; k++) {
      const out = this.out(from + ((until - from) * (k + 0.5)) / parts, angle);
      const [a, b, c, d] = [edge(k, -1), edge(k, 1), edge(k + 1, -1), edge(k + 1, 1)];
      to.tri(a, b, c, color, out).tri(b, c, d, color, out);
    }
    return this;
  }

  /** A flat round patch. */
  spot(to: Sculpt, t: number, angle: number, radius: number, color: number, raise = 0.008): this {
    const [, , , wide] = this.ring(t);
    const edge = (i: number) =>
      this.at(
        t + (cos((i / 6) * 2 * PI) * radius) / this.length,
        angle + (sin((i / 6) * 2 * PI) * radius) / wide,
        raise,
      );
    const middle = this.at(t, angle, raise + 0.003);
    for (let i = 0; i < 6; i++) to.tri(middle, edge(i), edge(i + 1), color, this.out(t, angle));
    return this;
  }

  /** A row of flat plates or spikes along the back. `size` gets a number from 0 to 1 along the row. */
  crest(
    to: Sculpt,
    { from = 0, until = 1, count = 5, angle = 0, width = 0.06, lean = 0.5, thick = 0.4 },
    size: (share: number) => number,
    color: number,
    tip = color,
  ): this {
    for (let i = 0; i < count; i++) {
      const share = count === 1 ? 0 : i / (count - 1);
      const t = from + (until - from) * share;
      const along = this.along(t);
      const base = this.at(t, angle, -0.02);
      const direction = this.out(t, angle)
        .addScaledVector(along, -lean * this.flip)
        .normalize();
      const end = base.clone().addScaledVector(direction, size(share) + 0.02);
      to.leaf(base, end, along, width, color, tip, thick, 0.35);
    }
    return this;
  }
}
