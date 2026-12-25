import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  DodecahedronGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  RingGeometry,
  Vector3,
} from 'three';
import type { Effect } from './effects';
import { rand } from './noise';

/** What small flying things look like, and how they move. */
export interface PuffKind {
  readonly shape: BufferGeometry;
  /** Each has one of these. */
  readonly colors: readonly number[];
  readonly size: number;
  /** Seconds until one has shrunk to nothing. */
  readonly life: number;
  /** Tiles per second, per second. */
  readonly gravity?: number;
  /** Shines, no matter where the sun is. */
  readonly bright?: boolean;
}

export const roundPuff = new DodecahedronGeometry(1);
export const grit = new IcosahedronGeometry(1.15, 0);
export const splinter = new BoxGeometry(3.6, 0.8, 0.8);

const lit = new MeshStandardMaterial({ flatShading: true });
const unlit = new MeshBasicMaterial();
/** The lowest that things fall. */
const GROUND = 0.03;
const TUMBLE_AXIS = new Vector3(1, 0.6, 0.4).normalize();
const TUMBLE_SPEED = 11;
const matrix = new Matrix4();
const turn = new Quaternion();
const scale = new Vector3();

interface Puff {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly size: number;
  age: number;
}

/** Many small things drawn at once, such as splinters or a trail. It goes on until it is finished. */
export class Puffs implements Effect {
  readonly model: InstancedMesh;
  private readonly kind: PuffKind;
  private readonly most: number;
  private readonly puffs: Puff[] = [];
  private finished = false;

  constructor(kind: PuffKind, most: number) {
    this.kind = kind;
    this.most = most;
    this.model = new InstancedMesh(kind.shape, kind.bright ? unlit : lit, most);
    // It moves about, so its size at the start says nothing about whether it is in view.
    this.model.frustumCulled = false;
    this.model.count = 0;
    const color = new Color();
    for (let i = 0; i < most; i++) {
      this.model.setColorAt(i, color.set(kind.colors[i % kind.colors.length] ?? 0xffffff));
    }
  }

  /** Adds one, unless there are too many already. */
  emit(at: Vector3, speed = new Vector3()): void {
    if (this.puffs.length >= this.most) return;
    const size = this.kind.size * (0.7 + 0.6 * rand(this.puffs.length, 1, 23));
    this.puffs.push({ at: at.clone(), speed: speed.clone(), size, age: 0 });
  }

  /** Throws some to all sides, `out` and `up` tiles per second fast. */
  burst(at: Vector3, count: number, out: number, up: number): void {
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.6 * rand(i, 2, 23)) / count) * 2 * Math.PI;
      const push = out * (0.55 + 0.6 * rand(i, 3, 23));
      const rise = up * (0.4 + 0.9 * rand(i, 4, 23));
      this.emit(at, new Vector3(Math.cos(angle) * push, rise, Math.sin(angle) * push));
    }
  }

  /** Lets it end once all are gone. */
  finish(): void {
    this.finished = true;
  }

  update(seconds: number): boolean {
    const { life, gravity = 0 } = this.kind;
    this.puffs.forEach((puff, i) => {
      puff.age += seconds;
      puff.speed.y -= gravity * seconds;
      puff.at.addScaledVector(puff.speed, seconds);
      if (puff.at.y < GROUND) {
        puff.at.y = GROUND;
        puff.speed.multiplyScalar(0.5).setY(0);
      }
      turn.setFromAxisAngle(TUMBLE_AXIS, i * 2 + (gravity ? puff.age * TUMBLE_SPEED : 0));
      scale.setScalar(puff.size * Math.max(0, 1 - (puff.age / life) ** 2));
      this.model.setMatrixAt(i, matrix.compose(puff.at, turn, scale));
    });
    this.model.count = this.puffs.length;
    this.model.instanceMatrix.needsUpdate = true;
    if (!this.finished || this.puffs.some(({ age }) => age < life)) return true;
    this.model.dispose();
    return false;
  }
}

/** Drops puffs along a way at even distances, so that it has no gaps at any speed. */
export class Trail {
  readonly puffs: Puffs;
  private readonly spacing: number;
  /** How far puffs are from the way itself, at most. */
  private readonly stray: number;
  private last: Vector3 | null = null;
  private dropped = 0;

  constructor(kind: PuffKind, spacing: number, most: number, stray = 0) {
    this.puffs = new Puffs(kind, most);
    this.spacing = spacing;
    this.stray = stray;
  }

  follow(at: Vector3): void {
    this.last ??= at.clone();
    const steps = Math.floor(this.last.distanceTo(at) / this.spacing);
    for (let i = 1; i <= steps; i++) {
      const aside = [5, 6, 7].map((k) => 2 * rand(this.dropped, k, 23) - 1);
      const point = this.last.clone().lerp(at, i / steps);
      this.puffs.emit(point.addScaledVector(new Vector3().fromArray(aside), this.stray));
      this.dropped++;
    }
    if (steps > 0) this.last = at.clone();
  }
}

const ringShape = new RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2);

/** A flat ring that quickly grows around a hit and fades. */
export class Ring implements Effect {
  readonly model: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly radius: number;
  private readonly life: number;
  private age = 0;

  constructor(at: Vector3, radius: number, life = 0.3, color = 0xffffff) {
    const material = new MeshBasicMaterial({ color, transparent: true, depthWrite: false });
    this.model = new Mesh(ringShape, material);
    this.model.position.copy(at);
    this.radius = radius;
    this.life = life;
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { model, radius, life } = this;
    model.scale.setScalar(radius * MathUtils.smoothstep(this.age, -0.04, 0.12));
    model.material.opacity = 0.9 * Math.max(0, 1 - (this.age / life) ** 2);
    if (this.age < life) return true;
    model.material.dispose();
    return false;
  }
}

const FLASH_SECONDS = 0.14;
const flashMaterial = new MeshBasicMaterial({ vertexColors: true });

/** Something that flares up for a moment where a shot hits. */
export class Flash implements Effect {
  readonly model: Mesh;
  private readonly size: number;
  private age = 0;

  constructor(at: Vector3, shape: BufferGeometry, size: number) {
    this.model = new Mesh(shape, flashMaterial);
    this.model.position.copy(at);
    this.size = size;
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const share = MathUtils.lerp(0.25, 1, Math.min(1, this.age / FLASH_SECONDS));
    this.model.scale.setScalar(Math.max(0.01, this.size * Math.sin(Math.PI * share)));
    return this.age < FLASH_SECONDS;
  }
}
