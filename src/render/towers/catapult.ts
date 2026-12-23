import { DodecahedronGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import { Burst, DustCloud, type Effect, stoneChips } from '../effects';
import { addParts, type Part, stone, wood } from '../parts';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { headingTo, type TowerLook } from './look';

/** Arm angles in radians. At 0 it lies flat with the cup at the back; negative swings the cup up. */
const LOADED = 0.22;
const THROWN = -1.35;
const PIVOT_X = 0.14;
const PIVOT_HEIGHT = 0.79;
/** From the pivot to the stone in the cup, along the arm and above it. */
const CUP_REACH = 0.5;
const CUP_RISE = 0.18;

/** Moments after firing, in seconds. The whole cycle fits between two shots. */
export const RELEASE_SECONDS = 0.1;
const WIND_BACK = 0.55;
const WOUND = 1.45;
const RELOADED = 1.75;

const frame: readonly Part[] = [
  [wood, [0.86, 0.14, 0.14], [0, 0.15, 0.3]],
  [wood, [0.86, 0.14, 0.14], [0, 0.15, -0.3]],
  [wood, [0.14, 0.12, 0.6], [-0.3, 0.15, 0]],
  [wood, [0.14, 0.6, 0.12], [PIVOT_X, 0.5, 0.3]],
  [wood, [0.14, 0.6, 0.12], [PIVOT_X, 0.5, -0.3]],
  [wood, [0.1, 0.1, 0.6], [PIVOT_X, PIVOT_HEIGHT - 0.05, 0]],
];
/** Placed around the pivot. */
const arm: readonly Part[] = [
  [wood, [0.84, 0.08, 0.1], [-0.22, 0.04, 0]],
  [wood, [0.32, 0.08, 0.32], [-CUP_REACH, 0.06, 0]],
  [stone, [0.24, 0.3, 0.3], [0.24, -0.02, 0]],
];

/** A catapult that turns as a whole, and whose arm flings a stone up and over. */
export class Catapult implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly arm = new Group();
  private readonly stone = createStone();
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor() {
    addParts(this.top, frame);
    addParts(this.arm, arm);
    this.arm.position.set(PIVOT_X, PIVOT_HEIGHT, 0);
    this.stone.position.set(-CUP_REACH, CUP_RISE, 0);
    this.arm.add(this.stone);
    this.top.add(this.arm);
    this.model.add(this.top);
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.sinceShot += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.sinceShot = 0;
    this.pose();
  }

  private pose(): void {
    const time = this.sinceShot;
    this.arm.rotation.z = armAngle(time);
    const reloading = MathUtils.smoothstep(time, WOUND, RELOADED);
    this.stone.visible = time < RELEASE_SECONDS || reloading > 0;
    this.stone.scale.setScalar(time < RELEASE_SECONDS ? 1 : Math.max(0.01, reloading));
  }
}

function armAngle(time: number): number {
  // Speeds up until it hits the crossbar, shakes, and is slowly wound back.
  if (time < RELEASE_SECONDS) return MathUtils.lerp(LOADED, THROWN, (time / RELEASE_SECONDS) ** 2);
  if (time >= WOUND) return LOADED;
  const after = time - RELEASE_SECONDS;
  const shake = 0.16 * Math.exp(-9 * after) * Math.sin(38 * after);
  return MathUtils.lerp(THROWN + shake, LOADED, MathUtils.smoothstep(time, WIND_BACK, WOUND));
}

/** Where the stone leaves the cup of a catapult on this tile. */
export function releasePoint(tile: Vec2, heading: number): Vector3 {
  return new Vector3(-CUP_REACH, CUP_RISE, 0)
    .applyAxisAngle(new Vector3(0, 0, 1), THROWN)
    .add(new Vector3(PIVOT_X, PIVOT_HEIGHT, 0))
    .applyAxisAngle(new Vector3(0, 1, 0), -heading)
    .add(new Vector3(tile.x, 0, tile.y));
}

const STONE_RADIUS = 0.17;
/** How far a stone rises above a straight line. */
const ARC_HEIGHT = 1.3;
/** Radians per second. */
const TUMBLE_SPEED = 11;

const stoneShape = new DodecahedronGeometry(STONE_RADIUS);
const stoneMaterial = new MeshStandardMaterial({ color: 0x77776c, flatShading: true });
const up = new Vector3(0, 1, 0);

export function createStone(): Mesh {
  const stone = new Mesh(stoneShape, stoneMaterial);
  stone.castShadow = true;
  return stone;
}

export interface StoneThrow {
  /** Where the stone leaves the catapult. */
  readonly start: Vector3;
  readonly to: Vec2;
  /** Seconds until it leaves the catapult. */
  readonly delay: number;
  /** Seconds in the air after that. */
  readonly duration: number;
  /** Called with the point on the ground that it hit. */
  readonly onHit: (at: Vector3) => void;
}

/** A stone tumbling through the air. */
export class StoneFlight implements Effect {
  readonly model = createStone();
  private readonly plan: StoneThrow;
  private readonly end: Vector3;
  private readonly axis: Vector3;
  private age = 0;

  constructor(plan: StoneThrow) {
    this.plan = plan;
    this.end = new Vector3(plan.to.x, STONE_RADIUS, plan.to.y);
    // Across the direction of flight, so that it rolls forwards.
    this.axis = up.clone().cross(this.end.clone().sub(plan.start)).normalize();
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { start, delay, duration, onHit } = this.plan;
    const flying = this.age - delay;
    this.model.visible = flying >= 0;
    const progress = MathUtils.clamp(flying / duration, 0, 1);
    this.model.position.lerpVectors(start, this.end, progress);
    this.model.position.y += ARC_HEIGHT * 4 * progress * (1 - progress);
    this.model.quaternion.setFromAxisAngle(this.axis, Math.max(0, flying) * TUMBLE_SPEED);
    if (progress < 1) return true;
    onHit(this.end.clone().setY(0));
    return false;
  }
}

export const catapultLook: TowerLook = {
  create: () => new Catapult(),
  launch: (effects, { from, to, duration, splashRadius }) => {
    effects.add(
      new StoneFlight({
        start: releasePoint(from, headingTo(from, to)),
        to,
        delay: RELEASE_SECONDS,
        // A frame that comes late leaves less time than the arm takes to swing.
        duration: Math.max(0.01, duration - RELEASE_SECONDS),
        onHit: (at) => {
          effects.add(new DustCloud(at, splashRadius));
          effects.add(new Burst(at, stoneChips));
        },
      }),
    );
  },
};
