import {
  ConeGeometry,
  Euler,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { Claws, Vec2 } from '../sim/types';
import type { Effect } from './effects';
import { rand } from './noise';

/** Seconds in which it raises its claws or stands up again, and in which it brings them down. */
const RAISES = 0.25;
const FALLS = 0.14;

/** How far its arms are raised, and how far they have come down again, some seconds after it stopped. */
export function rakeAt(since: number, { standsSeconds, strikesAfterSeconds }: Claws) {
  const left = Math.min(1, (standsSeconds - since) / RAISES);
  const raised = MathUtils.clamp(Math.min(since / RAISES, left), 0, 1);
  const down = MathUtils.clamp((since - strikesAfterSeconds + FALLS) / FALLS, 0, 1);
  return { raised, down };
}

/** Tiles between two spikes, and from the dino to the first one. */
const APART = 0.2;
const BEGINS = 0.5;
/** Seconds in which a spike comes up, stays, and sinks again. */
const [COMES, STAYS, SINKS] = [0.12, 0.9, 0.5];

const spike = new ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
const ice = new MeshStandardMaterial({
  color: 0xaee8fb,
  emissive: 0x2a7fa8,
  emissiveIntensity: 0.4,
  flatShading: true,
  roughness: 0.25,
});
const [matrix, at, size] = [new Matrix4(), new Vector3(), new Vector3()];

interface Spike {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly high: number;
  /** Seconds until it comes up. */
  readonly after: number;
}

/** Spikes of ice that break out of the ground one after the other, all the way to a tower. */
export class IceSpikes implements Effect {
  readonly model: InstancedMesh;
  private readonly spikes: readonly Spike[];
  private readonly lasts: number;
  private age = 0;

  /** `runs` is how many seconds they take. */
  constructor(from: Vec2, to: Vec2, runs: number) {
    const [x, y] = [to.x - from.x, to.y - from.y];
    const length = Math.max(0.01, Math.hypot(x, y));
    const count = Math.max(1, Math.ceil((length - BEGINS) / APART));
    this.spikes = Array.from({ length: count }, (_, i) => {
      const share = Math.min(1, (BEGINS + i * APART) / length);
      const aside = (i % 2 ? 0.1 : -0.1) + 0.1 * (rand(i, 1, 89) - 0.5);
      return {
        at: new Vector3(
          from.x + x * share - (y / length) * aside,
          0,
          from.y + y * share + (x / length) * aside,
        ),
        // Leans the way they run.
        turn: new Quaternion().setFromEuler(
          new Euler((0.35 * y) / length, i, (-0.35 * x) / length, 'XZY'),
        ),
        high: 0.6 + 0.5 * rand(i, 2, 89),
        after: runs * share,
      };
    });
    this.lasts = runs + COMES + STAYS + SINKS;
    this.model = new InstancedMesh(spike, ice, count);
    this.model.castShadow = true;
    this.model.frustumCulled = false;
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    this.spikes.forEach((each, i) => {
      const since = this.age - each.after;
      const up = Math.min(since / COMES, 1 - (since - COMES - STAYS) / SINKS);
      const high = each.high * MathUtils.clamp(up, 0, 1);
      const wide = high > 0 ? 0.17 : 0;
      this.model.setMatrixAt(
        i,
        matrix.compose(at.copy(each.at), each.turn, size.set(wide, high, wide)),
      );
    });
    this.model.instanceMatrix.needsUpdate = true;
    return this.age < this.lasts;
  }
}
