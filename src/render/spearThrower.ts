import { Group, MathUtils } from 'three';
import { addParts, type Part, wood } from './parts';
import { createSpear } from './spear';
import type { TowerModel } from './tower';

/** How quickly it turns: the share of the way left shrinks by e this many times per second. */
const TURN_RATE = 14;
/** Arm angles from upright, in radians. Positive leans back. */
const COCKED = 0.55;
const THROWN = -0.75;
const ARM_LENGTH = 0.4;

/** Moments after a throw, in seconds. The whole cycle fits between two throws. */
const SWUNG = 0.07;
const PULL_BACK = 0.15;
const NEW_SPEAR = 0.2;
const READY = 0.42;

const platform: readonly Part[] = [
  [wood, [0.58, 0.1, 0.58], [0, 0.88, 0]],
  [wood, [0.12, 0.18, 0.07], [0, 1, 0.1]],
  [wood, [0.12, 0.18, 0.07], [0, 1, -0.1]],
];
const arm: readonly Part[] = [[wood, [0.09, ARM_LENGTH, 0.09], [0, ARM_LENGTH / 2, 0]]];

/** The turning top of a spear thrower: a platform with an arm that flings spears. */
export class SpearThrower implements TowerModel {
  readonly model: Group;
  private readonly top = new Group();
  private readonly arm = new Group();
  private readonly spear = new Group();
  private sinceThrow = Number.POSITIVE_INFINITY;
  private placed = false;

  /** `base` is the part that stands still. */
  constructor(base: Group) {
    this.model = base;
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
    if (heading !== null) {
      const turn = MathUtils.euclideanModulo(-heading - this.top.rotation.y + Math.PI, 2 * Math.PI);
      const share = this.placed ? 1 - Math.exp(-TURN_RATE * seconds) : 1;
      this.top.rotation.y += (turn - Math.PI) * share;
    }
    this.placed = true;
    this.sinceThrow += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.rotation.y = -heading;
    this.placed = true;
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
