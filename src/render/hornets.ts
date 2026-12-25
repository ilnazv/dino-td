import {
  type BufferGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { Kit } from './towers/kit';

const STRIPE = 0x2a1a10;
const BODY = 0xffc81f;
const [WING, WING_EDGE] = [0xffffff, 0xdff3ff];

let shape: BufferGeometry | undefined;
/** One hornet that flies towards +x. */
function hornetShape(): BufferGeometry {
  shape ??= new Kit()
    .ball([0.05, 0, 0], 0.05, BODY, [1.1, 0.9, 0.9], 0)
    .ball([-0.02, 0, 0], 0.056, STRIPE, [0.8, 1, 1], 0)
    .ball([-0.08, 0, 0], 0.052, BODY, [1.2, 0.9, 0.9], 0)
    .cone([-0.12, 0, 0], 0.025, 0.07, STRIPE, [0, 0, Math.PI / 2], 4)
    .leaf([0, 0.03, 0], [-0.06, 0.12, 0.13], [1, 0, 0], 0.08, WING, WING_EDGE)
    .leaf([0, 0.03, 0], [-0.06, 0.12, -0.13], [1, 0, 0], 0.08, WING, WING_EDGE)
    .build();
  return shape;
}
const material = new MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  emissive: 0x5a4a10,
});
const FORWARD = new Vector3(1, 0, 0);
const matrix = new Matrix4();
const turn = new Quaternion();
const scale = new Vector3();

/** Hornets that whirl around a point. */
export class Hornets {
  readonly model: InstancedMesh;
  private readonly size: number;

  constructor(count: number, size: number) {
    this.model = new InstancedMesh(hornetShape(), material, count);
    this.size = size;
    // They move about, so where they are at the start says nothing about whether they are in view.
    this.model.frustumCulled = false;
    // Pointing at them means what is behind them.
    this.model.raycast = () => {};
  }

  /** Puts them within `reach` tiles of a point and up to `height` above it. `share` of them are there. */
  fly(at: Vector3, reach: number, height: number, clock: number, share = 1): void {
    const { count } = this.model;
    for (let i = 0; i < count; i++) {
      const here = spot(i, clock, reach, height).add(at);
      const ahead = spot(i, clock + 0.03, reach, height)
        .add(at)
        .sub(here)
        .normalize();
      scale.setScalar(this.size * Math.min(1, Math.max(0, share * count - i)));
      turn.setFromUnitVectors(FORWARD, ahead);
      this.model.setMatrixAt(i, matrix.compose(here, turn, scale));
    }
    this.model.instanceMatrix.needsUpdate = true;
  }
}

/** Where one of them is at a moment. Each has its own speed, and every other one flies the other way round. */
function spot(i: number, clock: number, reach: number, height: number): Vector3 {
  const speed = 2.6 + 1.7 * ((i * 0.618) % 1);
  const angle = i * 2.4 + clock * speed * (i % 2 ? 1 : -1);
  const out = reach * (0.35 + 0.6 * Math.abs(Math.sin(i * 1.7 + clock * 1.3)));
  const up = height * (0.5 + 0.45 * Math.sin(i * 3.1 + clock * 3.7));
  return new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out);
}
