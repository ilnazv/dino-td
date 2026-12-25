import { MathUtils, type Mesh, Vector3 } from 'three';
import type { Effect } from '../../../effects';
import type { Spot } from './worker';

const SECONDS = 0.8;
/** Tiles that it flies. */
const FAR = 1.7;

/** A plant that came loose, flying over the heads of those who pulled it out. */
export class Uprooted implements Effect {
  readonly model: Mesh;
  private readonly from: Spot;
  private readonly towards: Spot;
  private readonly axis: Vector3;
  private age = 0;

  /** The shape of the model must be its own. `towards` is a direction, one tile long. */
  constructor(model: Mesh, from: Spot, towards: Spot) {
    this.model = model;
    this.from = from;
    this.towards = towards;
    this.axis = new Vector3(towards.z, 0, -towards.x);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const flown = Math.min(1, this.age / SECONDS);
    const { from, towards, model } = this;
    const height = 0.25 * (1 - flown) + 4.2 * flown * (1 - flown);
    model.position.set(from.x + towards.x * flown * FAR, height, from.z + towards.z * flown * FAR);
    model.quaternion.setFromAxisAngle(this.axis, flown * 5);
    model.scale.setScalar(1 - 0.6 * MathUtils.smoothstep(flown, 0.6, 1));
    if (flown < 1) return true;
    model.geometry.dispose();
    return false;
  }
}
