import { BoxGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec2 } from '../sim/types';
import type { Effect } from './effects';

/** Where a spear leaves its thrower. */
export const SPEAR_START_HEIGHT = 1.27;
/** Roughly the middle of a dino. */
const END_HEIGHT = 0.4;
/** How far a spear rises above a straight line. */
const ARC_HEIGHT = 0.3;

const box = new BoxGeometry(1, 1, 1);
const shaftMaterial = new MeshStandardMaterial({ color: 0xf0d9a0, flatShading: true });
const tipMaterial = new MeshStandardMaterial({ color: 0x5c5f66, flatShading: true });
const facing = new Matrix4();
const origin = new Vector3();
const up = new Vector3(0, 1, 0);

/** A spear pointing along +z, with its middle at the origin. */
export function createSpear(): Group {
  const spear = new Group();
  const shaft = new Mesh(box, shaftMaterial);
  shaft.scale.set(0.07, 0.07, 0.62);
  const tip = new Mesh(box, tipMaterial);
  tip.scale.set(0.12, 0.1, 0.18);
  tip.position.z = 0.36;
  spear.add(shaft, tip);
  for (const mesh of [shaft, tip]) mesh.castShadow = true;
  return spear;
}

export interface SpearThrow {
  readonly from: Vec2;
  readonly to: Vec2;
  /** Seconds in the air. */
  readonly duration: number;
  /** Where the target is now, so that the spear meets it, or null once it is gone. */
  readonly follow: () => Vec2 | null;
  readonly onHit: (at: Vector3) => void;
}

/** A spear in the air. */
export class SpearFlight implements Effect {
  readonly model = createSpear();
  private readonly start: Vector3;
  private readonly end: Vector3;
  private readonly plan: SpearThrow;
  private age = 0;

  constructor(plan: SpearThrow) {
    this.plan = plan;
    this.start = new Vector3(plan.from.x, SPEAR_START_HEIGHT, plan.from.y);
    this.end = new Vector3(plan.to.x, END_HEIGHT, plan.to.y);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const target = this.plan.follow();
    if (target) this.end.set(target.x, END_HEIGHT, target.y);
    const progress = Math.min(1, this.age / this.plan.duration);
    this.model.position.copy(this.pointAt(progress));
    const ahead = this.pointAt(progress + 0.01).sub(this.pointAt(progress - 0.01));
    // `Object3D.lookAt` expects a place in the scene, and this may be inside a group that has moved.
    this.model.quaternion.setFromRotationMatrix(facing.lookAt(ahead, origin, up));
    if (progress < 1) return true;
    this.plan.onHit(this.end);
    return false;
  }

  private pointAt(progress: number): Vector3 {
    const point = this.start.clone().lerp(this.end, progress);
    point.y += ARC_HEIGHT * 4 * progress * (1 - progress);
    return point;
  }
}
