import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Sculpt } from '../render/dinos/sculpt';
import { rand } from '../render/noise';

export type T3 = readonly [number, number, number];
type Paint = number | ((share: number, side: number) => number);
const UP = new Vector3(0, 1, 0);

/** The colours of the map's village, boulders and logs, and of the dinos' eyes, spikes and stripes. */
export const C = {
  wood: 0x8a5a34,
  darkWood: 0x6e4e32,
  paleWood: 0xb98a52,
  cut: 0xdcb77e,
  straw: 0xd9b45c,
  rope: 0xe0c48c,
  stone: 0x97928a,
  darkStone: 0x77736c,
  bone: 0xf3ead2,
  boneShade: 0xd3c39a,
  hide: 0xc49a6c,
  skin: 0xc98a5a,
  moss: 0x7fa552,
  leaf: 0x4f8f3e,
  leafLight: 0x6bad4f,
  tar: 0x2a2430,
  tarLight: 0x51455f,
  copper: 0xc77b3f,
  red: 0xd43a2a,
  teal: 0x2f9fb8,
  blue: 0x3f6f96,
  orange: 0xee7b30,
  yellow: 0xffd84a,
  cream: 0xffe6bd,
  dark: 0x3b1a1a,
} as const;

/** Collects coloured facets of a shape that does not bend. */
export class Kit {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];

  add(shape: BufferGeometry, color: number, at: T3 = [0, 0, 0], turn: T3 = [0, 0, 0]): this {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    const place = new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at);
    const from = flat.getAttribute('position');
    const p = new Vector3();
    const base = new Color(color);
    for (let i = 0; i < from.count; i++) {
      if (i % 3 === 0)
        base.set(color).multiplyScalar(0.95 + 0.1 * rand(this.positions.length, 5, 17));
      p.fromBufferAttribute(from, i).applyMatrix4(place);
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(base.r, base.g, base.b);
    }
    return this;
  }

  /** A flat face between corners, seen from the side where they go around to the left. */
  face(corners: readonly T3[], color: number): this {
    const [first, ...rest] = corners.map((corner) => new Vector3(...corner));
    for (let i = 0; i + 1 < rest.length; i++) {
      const facet = [first, rest[i], rest[i + 1]] as [Vector3, Vector3, Vector3];
      this.add(new BufferGeometry().setFromPoints(facet), color);
    }
    return this;
  }

  box(size: T3, at: T3, color: number, turn?: T3): this {
    return this.add(new BoxGeometry(...size), color, at, turn);
  }

  /** A round pole between two points. Its ends show `cap`. */
  log(a: T3, b: T3, r: number, color: number, { r2 = r, sides = 7, cap = color } = {}): this {
    const [from, to] = [new Vector3(...a), new Vector3(...b)];
    const along = to.clone().sub(from);
    const turn = new Quaternion().setFromUnitVectors(UP, along.clone().normalize());
    const length = along.length();
    const middle = from.add(to).multiplyScalar(0.5);
    const place = (shape: BufferGeometry) =>
      shape.applyQuaternion(turn).translate(middle.x, middle.y, middle.z);
    this.add(place(new CylinderGeometry(r2, r, length, sides, 1, true)), color);
    this.add(
      place(new CircleGeometry(r2, sides).rotateX(-Math.PI / 2).translate(0, length / 2, 0)),
      cap,
    );
    return this.add(
      place(new CircleGeometry(r, sides).rotateX(Math.PI / 2).translate(0, -length / 2, 0)),
      cap,
    );
  }

  /** A bent round shape through points, such as a tusk. */
  bend(points: readonly T3[], radius: (t: number) => number, paint: Paint, sides = 6): this {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    const steps = (points.length - 1) * 3;
    const { normals, binormals } = curve.computeFrenetFrames(steps);
    const at = (i: number, k: number) => {
      const angle = (k / sides) * 2 * Math.PI;
      const r = radius(i / steps);
      return curve
        .getPoint(i / steps)
        .addScaledVector(normals[i] as Vector3, Math.cos(angle) * r)
        .addScaledVector(binormals[i] as Vector3, Math.sin(angle) * r);
    };
    for (let i = 0; i < steps; i++) {
      for (let k = 0; k < sides; k++) {
        const color = typeof paint === 'number' ? paint : paint((i + 0.5) / steps, k / sides);
        const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k), at(i + 1, k + 1)];
        this.add(new BufferGeometry().setFromPoints([a, b, c, b, d, c]), color);
      }
    }
    const [end, tip] = [curve.getPoint(0), curve.getPoint(1)];
    const color = (t: number) => (typeof paint === 'number' ? paint : paint(t, 0));
    for (let k = 0; k < sides; k++) {
      this.add(new BufferGeometry().setFromPoints([end, at(0, k + 1), at(0, k)]), color(0));
      this.add(new BufferGeometry().setFromPoints([tip, at(steps, k), at(steps, k + 1)]), color(1));
    }
    return this;
  }

  /** An uneven stone. */
  rock(
    at: T3,
    r: number,
    color: number,
    { seed = 1, flat = 1, rough = 0.28, fine = 1, moss = 2 } = {},
  ): this {
    const shape = new IcosahedronGeometry(r, fine);
    const p = shape.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const key = Math.round((x / r) * 50) * 31 + Math.round((y / r) * 50) * 977;
      const grow = 1 - rough * rand(key, Math.round((z / r) * 50), seed);
      p.setXYZ(i, x * grow, y * grow * flat, z * grow);
    }
    // Facets that look up enough have moss, like the boulders on the map.
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < p.count; i += 3) {
      const corners = [a, b, c].map((corner, k) => corner.fromBufferAttribute(p, i + k).clone());
      const [q, r2, s] = corners as [Vector3, Vector3, Vector3];
      const up = r2.clone().sub(q).cross(s.clone().sub(q)).normalize().y;
      const facet = new BufferGeometry().setFromPoints(corners);
      this.add(facet, up > moss ? C.moss : color, at, [0, seed * 1.7, 0]);
    }
    return this;
  }

  /** A shiny eye like the dinos have, looking along +x. */
  eye(at: T3, r: number, iris: number = C.yellow, turn = 0): this {
    const kit = new Kit()
      .ball([0, 0, 0], r, iris, [0.7, 1, 1])
      .ball([r * 0.5, 0, 0], r * 0.55, 0x15100f, [0.5, 1.3, 0.8])
      .ball([r * 0.78, r * 0.38, -r * 0.25], r * 0.24, 0xffffff, [1, 1, 1], 0);
    return this.join(kit, new Matrix4().makeRotationY(-turn).setPosition(...at));
  }

  ball(at: T3, r: number, color: number, stretch: T3 = [1, 1, 1], detail = 1): this {
    return this.add(new IcosahedronGeometry(r, detail).scale(...stretch), color, at);
  }

  ring(at: T3, radius: number, r: number, color: number, turn: T3 = [Math.PI / 2, 0, 0]): this {
    return this.add(new TorusGeometry(radius, r, 5, 14), color, at, turn);
  }

  cone(at: T3, r: number, height: number, color: number, turn?: T3, sides = 6): this {
    return this.add(
      new CylinderGeometry(0, r, height, sides).translate(0, height / 2, 0),
      color,
      at,
      turn,
    );
  }

  /** Turns a profile of radius and height pairs around the middle. */
  lathe(profile: readonly (readonly [number, number])[], paint: Paint, sides = 12): this {
    for (let i = 0; i + 1 < profile.length; i++) {
      const pair = [profile[i], profile[i + 1]].map((p) => new Vector2(p?.[0], p?.[1]));
      for (let k = 0; k < sides; k++) {
        const step = (2 * Math.PI) / sides;
        const strip = new LatheGeometry(pair, 1, k * step, step);
        this.add(strip, typeof paint === 'number' ? paint : paint(i, k));
      }
    }
    return this;
  }

  disc(at: T3, r: number, color: number, sides = 14): this {
    return this.add(new CircleGeometry(r, sides).rotateX(-Math.PI / 2), color, at);
  }

  /** A closed leaf, feather or plate. */
  leaf(a: T3, b: T3, side: T3, width: number, color: number, tip = color, thick = 0.2): this {
    const [from, to, across] = [a, b, side].map((p) => new Vector3(...p)) as [
      Vector3,
      Vector3,
      Vector3,
    ];
    const shape = new Sculpt().leaf(from, to, across, width, 0xffffff, 0xffffff, thick).build();
    const p = shape.getAttribute('position');
    // The first of each two facets is at its root, the second at its tip.
    for (let i = 0; i < p.count; i += 3) {
      const facet = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k));
      this.add(new BufferGeometry().setFromPoints(facet), (i / 3) % 2 ? tip : color);
    }
    return this;
  }

  /** Rope wound around a pole. */
  winding(a: T3, b: T3, r: number, turns = 3, color: number = C.rope): this {
    const [from, to] = [new Vector3(...a), new Vector3(...b)];
    for (let i = 0; i < turns; i++) {
      const p = from.clone().lerp(to, i / turns);
      const q = from.clone().lerp(to, (i + 0.82) / turns);
      this.log(p.toArray(), q.toArray(), r * (i % 2 ? 0.94 : 1), color, { sides: 8 });
    }
    return this;
  }

  /** Repeats something around the middle, facing outwards along +x at first. */
  around(count: number, make: (kit: Kit, i: number) => void, start = 0): this {
    for (let i = 0; i < count; i++) {
      const kit = new Kit();
      make(kit, i);
      this.join(kit, new Matrix4().makeRotationY(-start - (i / count) * 2 * Math.PI));
    }
    return this;
  }

  join(kit: Kit, place: Matrix4): this {
    const p = new Vector3();
    for (let i = 0; i < kit.positions.length; i += 3) {
      p.fromArray(kit.positions, i).applyMatrix4(place);
      this.positions.push(p.x, p.y, p.z);
    }
    for (const c of kit.colors) this.colors.push(c);
    return this;
  }

  /** `grounded` darkens what is close to the ground, as if less light got there. */
  build({ grounded = false } = {}): BufferGeometry {
    const colors = this.colors.map((c, i) => {
      if (!grounded) return c;
      const y = this.positions[i - (i % 3) + 1] ?? 0;
      return c * (0.68 + 0.32 * Math.min(1, Math.max(0, y / 0.4)));
    });
    const shape = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(this.positions, 3))
      .setAttribute('color', new Float32BufferAttribute(colors, 3));
    shape.computeVertexNormals();
    return shape;
  }
}

const matte = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
const glowing = new MeshBasicMaterial({ vertexColors: true });

/** Remembers what was built, as all towers with one look share their shapes. */
export function once(make: () => Kit, options?: { grounded?: boolean }): () => Mesh {
  let shape: BufferGeometry | undefined;
  return () => {
    shape ??= make().build(options);
    const mesh = new Mesh(shape, matte);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
}

/** Darkens facets that look down or aside a little, so that glowing things have edges too. */
function shade(shape: BufferGeometry): BufferGeometry {
  const [normal, color] = [shape.getAttribute('normal'), shape.getAttribute('color')];
  for (let i = 0; i < color.count; i++) {
    const light = 0.84 + 0.16 * normal.getY(i) + 0.08 * normal.getZ(i);
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light ** 2, color.getZ(i) * light);
  }
  return shape;
}

/** The same for things that give light. */
export function glow(make: () => Kit): () => Mesh {
  let shape: BufferGeometry | undefined;
  return () => {
    shape ??= shade(make().build());
    return new Mesh(shape, glowing);
  };
}

/** A rope that can be stretched between two points. */
export class Cord extends Mesh<BufferGeometry, MeshStandardMaterial> {
  constructor(r: number, color: number) {
    super(new CylinderGeometry(r, r, 1, 5), new MeshStandardMaterial({ color, flatShading: true }));
    this.castShadow = true;
  }

  span(a: Vector3, b: Vector3): void {
    const along = b.clone().sub(a);
    const length = Math.max(0.001, along.length());
    this.position.copy(a).add(b).multiplyScalar(0.5);
    this.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
    this.scale.set(1, length, 1);
  }
}
