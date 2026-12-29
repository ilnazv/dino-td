import {
  type BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { rand } from './noise';
import { roundPuff } from './puffs';

export interface MoteKind {
  /** What each goes through while it fades. */
  readonly colors: readonly [number, ...number[]];
  readonly size: number;
  /** Seconds until one is gone. */
  readonly life: number;
  /** Round if left out. */
  readonly shape?: BufferGeometry;
}

export const fireMotes: MoteKind = {
  colors: [0xffe36a, 0xff8a2a, 0xc8321a],
  size: 0.075,
  life: 0.45,
};

export const magicMotes: MoteKind = {
  colors: [0xffc2ff, 0xd44cff, 0x7a1fa8],
  size: 0.05,
  life: 0.7,
};

/** Two flat bars across each other that face the game's camera. */
function plus() {
  const [bar, half] = [1, 0.34];
  const cross = new Shape();
  const corners = [
    [half, half],
    [half, bar],
    [-half, bar],
    [-half, half],
    [-bar, half],
    [-bar, -half],
    [-half, -half],
    [-half, -bar],
    [half, -bar],
    [half, -half],
    [bar, -half],
    [bar, half],
  ] as const;
  cross.setFromPoints(corners.map(([x, y]) => new Vector2(x, y)));
  return new ShapeGeometry(cross).lookAt(new Vector3(1, 1, 1));
}

export const healthMotes: MoteKind = {
  colors: [0xc8ffb0, 0x6cf06a, 0x35c04a],
  size: 0.12,
  life: 0.9,
  shape: plus(),
};

interface Mote {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly size: number;
  age: number;
}

const MOST = 160;
const material = new MeshBasicMaterial();
const matrix = new Matrix4();
const upright = new Quaternion();
const color = new Color();
const scale = new Vector3();

/** Glowing specks that rise and fade, such as fumes. It never ends, and the oldest make room for new ones. */
export class Motes {
  readonly model = new Group();
  private readonly mesh: InstancedMesh;
  private readonly kind: MoteKind;
  private readonly colors: readonly Color[];
  private readonly motes: Mote[] = [];
  private made = 0;

  constructor(kind: MoteKind) {
    this.kind = kind;
    this.colors = kind.colors.map((each) => new Color(each));
    this.mesh = new InstancedMesh(kind.shape ?? roundPuff, material, MOST);
    this.mesh.frustumCulled = false;
    // They are too small and quick to point at.
    this.mesh.raycast = () => {};
    this.mesh.setColorAt(0, color);
    this.mesh.count = 0;
    this.model.add(this.mesh);
  }

  /** Lets one rise from within `spread` tiles of a point. */
  rise(at: Vector3, spread: number, speed: number): void {
    const aside = this.direction().multiplyScalar(spread * this.random(4));
    const up = new Vector3(0, speed * (0.5 + this.random(5)), 0);
    this.add(at.clone().add(aside), up, 0.6 + 0.8 * this.random(6));
  }

  /** Throws many to all sides, about `radius` tiles far. */
  burst(at: Vector3, count: number, radius: number): void {
    for (let i = 0; i < count; i++) {
      const aside = this.direction();
      const from = at.clone().addScaledVector(aside, 0.25 * radius);
      const speed = aside.setY(0).multiplyScalar(1.7 * radius);
      speed.y = 0.9 * (0.5 + this.random(5));
      this.add(from, speed, 1.4 + 0.8 * this.random(6));
    }
  }

  update(seconds: number): void {
    const { life, size } = this.kind;
    this.motes.forEach((mote, i) => {
      mote.age += seconds;
      mote.at.addScaledVector(mote.speed, seconds);
      mote.speed.multiplyScalar(Math.exp(-1.5 * seconds));
      const share = Math.min(1, mote.age / life);
      const grown = Math.sin(Math.PI * MathUtils.lerp(0.25, 1, share));
      scale.setScalar(Math.max(0, size * mote.size * grown));
      this.mesh.setMatrixAt(i, matrix.compose(mote.at, upright, scale));
      this.mesh.setColorAt(i, this.colorAt(share));
    });
    this.mesh.count = this.motes.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  clear(): void {
    this.motes.length = 0;
    this.mesh.count = 0;
  }

  private colorAt(share: number): Color {
    const place = share * (this.colors.length - 1);
    const from = this.colors[Math.floor(place)];
    const to = this.colors[Math.ceil(place)];
    return from && to ? color.copy(from).lerp(to, place % 1) : color;
  }

  private add(at: Vector3, speed: Vector3, size: number): void {
    this.motes[this.made++ % MOST] = { at, speed, size, age: 0 };
  }

  private direction(): Vector3 {
    const [x, y, z] = [1, 2, 3].map((k) => 2 * this.random(k) - 1);
    return new Vector3(x, y, z).normalize();
  }

  private random(k: number): number {
    return rand(this.made, k, 41);
  }
}
