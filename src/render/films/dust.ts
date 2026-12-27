import {
  AdditiveBlending,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { rand, smooth } from '../noise';
import { roundPuff } from '../puffs';
import type { RoadPoint } from './filmSet';

const SPECKS = 150;
/** The space around the camera that has dust: tiles along the road, up, and aside. */
const ROOM = [9, 1.7, 7] as const;
/** Tiles per second that the air moves. */
const WIND = [-0.16, 0.035, 0.11] as const;
const SIZE = 0.012;
/** Specks closer to the camera than this many tiles fade, or they would be large blots. */
const CLOSE = { from: 1, to: 2 } as const;

const upright = new Quaternion();
const matrix = new Matrix4();
const spot = new Vector3();
const scale = new Vector3();

/** Specks that shine in the sun and drift past the camera. The same moment always looks the same. */
export class Dust {
  readonly model = new InstancedMesh(
    roundPuff,
    new MeshBasicMaterial({
      color: 0xffe2a8,
      transparent: true,
      opacity: 0.85,
      blending: AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    SPECKS,
  );

  constructor() {
    this.model.frustumCulled = false;
  }

  /** Dust that leaves the space around the camera comes in again on the other side. */
  show(seconds: number, eye: RoadPoint): void {
    for (let i = 0; i < SPECKS; i++) {
      const at = ROOM.map((length, axis) => {
        const sway = 0.12 * Math.sin(seconds * (0.5 + rand(i, axis, 92)) + i);
        const place = rand(i, axis, 91) * length + (WIND[axis] ?? 0) * seconds + sway;
        const middle = axis === 1 ? length / 2 : (eye[axis] ?? 0);
        return middle + wrap(place - middle, length);
      }) as [number, number, number];
      spot.set(...at);
      const fromEdge = Math.min(
        ...ROOM.map((length, axis) => {
          const middle = axis === 1 ? length / 2 : (eye[axis] ?? 0);
          return length / 2 - Math.abs((at[axis] ?? 0) - middle);
        }),
      );
      const away = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      const seen = smooth(0, 0.4, fromEdge) * smooth(CLOSE.from, CLOSE.to, away);
      scale.setScalar(SIZE * (0.5 + rand(i, 5, 93)) * seen);
      this.model.setMatrixAt(i, matrix.compose(spot, upright, scale));
    }
    this.model.instanceMatrix.needsUpdate = true;
  }
}

/** Brings a place into the range around 0 that is `length` long. */
function wrap(place: number, length: number): number {
  return place - length * Math.round(place / length);
}
