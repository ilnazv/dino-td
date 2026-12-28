import { Group, MathUtils, type Object3D, type Quaternion, Vector3 } from 'three';
import { DustCloud, type Effect, Effects } from './effects';
import { grit, type PuffKind, Puffs } from './puffs';

/** Seconds from the back of the dino to the ground. */
export const FALL_SECONDS = 0.75;
/** Tiles that it rises above the straight way down. */
const ARC = 1.1;
const TURNS = 0.6;
const LIES = 0.9;
const SHRINKS = 0.35;
const DUST = 0.75;
const CHIPS = 14;
const chips: PuffKind = {
  shape: grit,
  colors: [0xa4583a, 0xd08a58, 0xb5663e, 0xe0a870],
  size: 0.1,
  life: 0.8,
  gravity: 8,
};

/** A slab of cliff that breaks off the back of a dino, tumbles down and lands with dust and bits of rock. */
export class FallingSlab implements Effect {
  readonly model = new Group();
  private readonly slab: Object3D;
  private readonly from: Vector3;
  private readonly to: Vector3;
  private readonly turned: Quaternion;
  private readonly size: number;
  private readonly axis: Vector3;
  private readonly effects = new Effects();
  private readonly breaks: boolean;
  private age = 0;
  private landed = false;

  /** One that `breaks` is gone as it lands, as something else lies there then. */
  constructor(slab: Object3D, to: Vector3, breaks = false) {
    this.breaks = breaks;
    this.slab = slab;
    this.from = slab.position.clone();
    this.to = to.clone();
    this.turned = slab.quaternion.clone();
    this.size = slab.scale.x;
    // It rolls the way that it falls.
    this.axis = new Vector3(to.z - this.from.z, 0, this.from.x - to.x);
    if (this.axis.lengthSq() < 1e-6) this.axis.set(1, 0, 0);
    this.axis.normalize();
    this.model.add(slab, this.effects.model);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { age, axis, from, size, slab, to, turned } = this;
    const share = Math.min(1, age / FALL_SECONDS);
    slab.position.lerpVectors(from, to, share);
    // Falls faster and faster.
    slab.position.y = MathUtils.lerp(from.y, to.y, share ** 2) + ARC * 4 * share * (1 - share);
    slab.quaternion.setFromAxisAngle(axis, TURNS * 2 * Math.PI * share).multiply(turned);
    const end = FALL_SECONDS + LIES;
    slab.scale.setScalar(size * (1 - MathUtils.smoothstep(age, end - SHRINKS, end)));
    if (share === 1 && !this.landed) this.land();
    if (this.landed && this.breaks) slab.visible = false;
    this.effects.update(seconds);
    return age < end;
  }

  private land(): void {
    this.landed = true;
    const ground = this.to.clone().setY(0);
    this.effects.add(new DustCloud(ground, DUST));
    const flying = new Puffs(chips, CHIPS);
    flying.burst(ground.setY(0.15), CHIPS, 1.7, 2.6);
    flying.finish();
    this.effects.add(flying);
  }
}

/** Where a slab lands that nothing catches: beside the dino, on the side that it came from. */
export function besideDino(slab: Object3D, heading: Quaternion, side: number): Vector3 {
  const aside = new Vector3(-0.15, 0, 1.15 * side).applyQuaternion(heading);
  return slab.position.clone().add(aside).setY(0.12);
}
