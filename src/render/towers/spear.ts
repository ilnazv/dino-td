import { BoxGeometry, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import { Burst, type Effect } from '../effects';
import { addParts, type Part, stone, wood } from '../parts';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import type { TowerLook } from './look';

/** Arm angles from upright, in radians. Positive leans back. */
const COCKED = 0.55;
const THROWN = -0.75;
const ARM_LENGTH = 0.4;

/** Moments after a throw, in seconds. The whole cycle fits between two throws. */
const SWUNG = 0.07;
const PULL_BACK = 0.15;
const NEW_SPEAR = 0.2;
const READY = 0.42;

/** The part that stands still. */
const base: readonly Part[] = [
  [stone, [0.72, 0.24, 0.72], [0, 0.12, 0]],
  [wood, [0.34, 0.6, 0.34], [0, 0.54, 0]],
];
const platform: readonly Part[] = [
  [wood, [0.58, 0.1, 0.58], [0, 0.88, 0]],
  [wood, [0.12, 0.18, 0.07], [0, 1, 0.1]],
  [wood, [0.12, 0.18, 0.07], [0, 1, -0.1]],
];
const arm: readonly Part[] = [[wood, [0.09, ARM_LENGTH, 0.09], [0, ARM_LENGTH / 2, 0]]];

/** The turning top of a spear thrower: a platform with an arm that flings spears. */
export class SpearThrower implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly arm = new Group();
  private readonly spear = new Group();
  private sinceThrow = Number.POSITIVE_INFINITY;

  constructor() {
    addParts(this.model, base);
    addParts(this.top, platform);
    addParts(this.arm, arm);
    this.arm.position.y = 0.93;
    const held = createSpear();
    held.rotation.y = Math.PI / 2;
    this.spear.add(held);
    this.spear.position.y = ARM_LENGTH;
    this.arm.add(this.spear);
    this.top.add(this.arm);
    this.model.add(this.top);
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.sinceThrow += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.sinceThrow = 0;
    this.pose();
  }

  private pose(): void {
    const { smoothstep, lerp } = MathUtils;
    const time = this.sinceThrow;
    const angle =
      time < PULL_BACK
        ? lerp(COCKED, THROWN, smoothstep(time, 0, SWUNG))
        : lerp(THROWN, COCKED, smoothstep(time, PULL_BACK, READY));
    this.arm.rotation.z = angle;
    // Keeps the spear level while the arm leans.
    this.spear.rotation.z = -angle;
    this.spear.visible = time > NEW_SPEAR;
    this.spear.scale.setScalar(Math.max(0.01, smoothstep(time, NEW_SPEAR, READY)));
  }
}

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

export const spearLook: TowerLook = {
  create: () => new SpearThrower(),
  launch: (effects, { from, to, duration, follow, onLand }) => {
    const onHit = (at: Vector3) => {
      effects.add(new Burst(at));
      onLand?.();
    };
    effects.add(new SpearFlight({ from, to, duration, follow, onHit }));
  },
};
