import { MathUtils, type Object3D, type Quaternion, Vector3 } from 'three';
import type { Effect } from './effects';

/** Seconds until it is gone, and at the end in which it shrinks. */
const LIFE = 1.3;
const SHRINK = 0.3;
/** Seconds until it lies on the ground. */
const FLIGHT = 0.62;
const GRAVITY = 11.2;
const GROUND = 0.06;

/** A plate that was knocked off a dino. It spins through the air and stays behind. */
export class LoosePlate implements Effect {
  readonly model: Object3D;
  private readonly from: Vector3;
  private readonly turned: Quaternion;
  private readonly size: number;
  private readonly push: Vector3;
  private readonly spin: Vector3;
  private age = 0;

  /** `heading` is how the dino is turned, and `side` is 1 or -1. */
  constructor(plate: Object3D, heading: Quaternion, side: number) {
    this.model = plate;
    this.from = plate.position.clone();
    this.turned = plate.quaternion.clone();
    this.size = plate.scale.x;
    this.push = new Vector3(-0.9, 1.7, 1.2 * side).applyQuaternion(heading);
    this.spin = new Vector3(0.7 * side, 1, 0).normalize().applyQuaternion(heading);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { age, from, model, push, spin, turned } = this;
    const air = Math.min(age, FLIGHT);
    model.position.copy(from).addScaledVector(push, air);
    model.position.y = Math.max(GROUND, model.position.y - (GRAVITY / 2) * air ** 2);
    model.quaternion.setFromAxisAngle(spin, 5 * air).multiply(turned);
    model.scale.setScalar(this.size * (1 - MathUtils.smoothstep(age, LIFE - SHRINK, LIFE)));
    return age < LIFE;
  }
}
