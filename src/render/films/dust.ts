import {
  AdditiveBlending,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  NormalBlending,
  Quaternion,
  Vector3,
} from 'three';
import { rand, smooth } from '../noise';
import { roundPuff } from '../puffs';
import type { RoadPoint } from './filmSet';

/** What drifts past the camera. */
interface Air {
  readonly specks: number;
  readonly color: number;
  /** Whether each speck shines, and does not only cover what is behind it. */
  readonly shines: boolean;
  /** The space around the camera that has them: tiles along the road, up, and aside. */
  readonly room: readonly [number, number, number];
  /** Tiles per second that the air moves. */
  readonly wind: readonly [number, number, number];
  readonly size: number;
  /** Specks closer to the camera than this many tiles fade, or they would be large blots. */
  readonly close: { readonly from: number; readonly to: number };
}
const sunny: Air = {
  specks: 150,
  color: 0xffe2a8,
  shines: true,
  room: [9, 1.7, 7],
  wind: [-0.16, 0.035, 0.11],
  size: 0.012,
  close: { from: 1, to: 2 },
};
/** A snowstorm. */
export const snowy: Air = {
  specks: 1300,
  color: 0xeaf3ff,
  shines: false,
  room: [8, 3.4, 8],
  wind: [2.3, -1.2, -1.1],
  size: 0.017,
  close: { from: 0.4, to: 1.1 },
};

const upright = new Quaternion();
const matrix = new Matrix4();
const spot = new Vector3();
const scale = new Vector3();

/** Specks of dust that shine in the sun, or snow, which drift past the camera. The same moment always looks the same. */
export class Dust {
  readonly model: InstancedMesh;

  constructor(private readonly air = sunny) {
    const { color, shines, specks } = air;
    const paint = new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: shines ? AdditiveBlending : NormalBlending,
      depthWrite: false,
      fog: false,
    });
    this.model = new InstancedMesh(roundPuff, paint, specks);
    this.model.frustumCulled = false;
  }

  /** Dust that leaves the space around the camera comes in again on the other side. */
  show(seconds: number, eye: RoadPoint): void {
    const { specks, room, wind, size, close } = this.air;
    for (let i = 0; i < specks; i++) {
      const at = room.map((length, axis) => {
        const sway = 0.12 * Math.sin(seconds * (0.5 + rand(i, axis, 92)) + i);
        const place = rand(i, axis, 91) * length + (wind[axis] ?? 0) * seconds + sway;
        const middle = axis === 1 ? length / 2 : (eye[axis] ?? 0);
        return middle + wrap(place - middle, length);
      }) as [number, number, number];
      spot.set(...at);
      const fromEdge = Math.min(
        ...room.map((length, axis) => {
          const middle = axis === 1 ? length / 2 : (eye[axis] ?? 0);
          return length / 2 - Math.abs((at[axis] ?? 0) - middle);
        }),
      );
      const away = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      const seen = smooth(0, 0.4, fromEdge) * smooth(close.from, close.to, away);
      scale.setScalar(size * (0.5 + rand(i, 5, 93)) * seen);
      this.model.setMatrixAt(i, matrix.compose(spot, upright, scale));
    }
    this.model.instanceMatrix.needsUpdate = true;
  }
}

/** Brings a place into the range around 0 that is `length` long. */
function wrap(place: number, length: number): number {
  return place - length * Math.round(place / length);
}
