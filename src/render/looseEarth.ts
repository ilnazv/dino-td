import {
  Color,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { rand } from './noise';
import { grit, type PuffKind, roundPuff } from './puffs';

/** The colours of earth that was dug up. */
export const EARTH = [0xb5663e, 0x8f4a2c, 0xd08a58, 0x9c5836] as const;

/** Those of ridges, which are lighter, so that they stand out from the soft ground. */
const FRESH = [0xe8ab7a, 0xd6905c, 0xf2c296, 0xc67d4c] as const;

/** Earth that flies when a dino digs, or when its tunnel comes down. */
export const flyingEarth: PuffKind = {
  shape: grit,
  colors: EARTH,
  size: 0.07,
  life: 0.65,
  gravity: 7,
};

/** Clods at once. The oldest make room for new ones. */
const MOST = 900;
/** Seconds in which one comes up, and until it has sunk back. */
const [COMES, STAYS] = [0.12, 1.15];
const material = new MeshStandardMaterial({ flatShading: true });
const [matrix, turn, scale, at] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
const TUMBLE_AXIS = new Vector3(1, 0.6, 0.4).normalize();

interface Clod {
  readonly x: number;
  readonly z: number;
  readonly size: number;
  age: number;
}

/** Ridges of clods that dinos push up as they dig along, drawn all at once. */
export class LooseEarth {
  readonly model = new InstancedMesh(roundPuff, material, MOST);
  private readonly clods: Clod[] = [];
  private made = 0;

  constructor() {
    this.model.frustumCulled = false;
    this.model.raycast = () => {};
    this.model.castShadow = true;
    this.model.count = 0;
    const color = new Color();
    for (let i = 0; i < MOST; i++)
      this.model.setColorAt(i, color.set(FRESH[i % FRESH.length] ?? FRESH[0]));
  }

  /** Pushes one up around here. */
  push({ x, z }: Vector3, size: number): void {
    const stray = (k: number) => (rand(this.made, k, 47) - 0.5) * 1.4 * size;
    const grown = size * (0.75 + 0.5 * rand(this.made, 3, 47));
    this.clods[this.made++ % MOST] = { x: x + stray(1), z: z + stray(2), size: grown, age: 0 };
  }

  update(seconds: number): void {
    this.clods.forEach((clod, i) => {
      clod.age += seconds;
      const { x, z, size, age } = clod;
      const up = MathUtils.smoothstep(age, 0, COMES) * (1 - MathUtils.smoothstep(age, 0.5, STAYS));
      scale.set(size, size, size).multiplyScalar(Math.max(0.001, up));
      turn.setFromAxisAngle(TUMBLE_AXIS, i * 2);
      this.model.setMatrixAt(i, matrix.compose(at.set(x, size * 0.4 * up, z), turn, scale));
    });
    this.model.count = this.clods.length;
    this.model.instanceMatrix.needsUpdate = true;
  }

  clear(): void {
    this.clods.length = 0;
    this.model.count = 0;
  }
}
