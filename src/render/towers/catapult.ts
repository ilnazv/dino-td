import { Group, MathUtils, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import { Dent, DustCloud, type Effect } from '../effects';
import { grit, type PuffKind, Puffs, roundPuff, Trail } from '../puffs';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { colors } from './kit';
import { headingTo, overshoot, type TowerLook } from './look';
import { ARM, createArm, createBoulder, createFrame } from './mangonel';

const { clamp, lerp, smoothstep } = MathUtils;

/** Arm angles from upright, in radians. Positive leans back. */
const LOADED = 1.32;
const THROWN = -0.02;
const PIVOT_HEIGHT = 0.3;

/** Moments after firing, in seconds. The whole cycle fits between two shots. */
export const RELEASE_SECONDS = 0.1;
const WIND_BACK = 0.7;
const WOUND = 1.5;
const RELOADED = 1.75;

/** A log catapult that turns as a whole, and whose arm slams against the crossbar. */
export class Catapult implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly arm = new Group();
  private readonly stone = new Group();
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor() {
    this.stone.name = 'stone';
    this.stone.add(createBoulder());
    this.stone.position.set(0.16, ARM - 0.02, 0);
    this.arm.add(createArm(), this.stone);
    this.arm.position.y = PIVOT_HEIGHT;
    this.body.add(createFrame(), this.arm);
    this.top.add(this.body);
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

  /** Where the boulder is now, as seen from the middle of the tower. */
  basket(): Vector3 {
    this.model.updateMatrixWorld(true);
    return this.model.worldToLocal(this.stone.getWorldPosition(new Vector3()));
  }

  private pose(): void {
    const time = this.sinceShot;
    this.arm.rotation.z = armAngle(time);
    // The whole frame shudders when the arm hits the crossbar.
    this.body.rotation.z = -0.05 * shiver(time - 0.08, 34, 7);
    // Keeps the boulder upright while the arm swings.
    this.stone.rotation.z = -this.arm.rotation.z;
    // The next one drops into the basket and bounces a little.
    const size = time < RELEASE_SECONDS ? 1 : overshoot(smoothstep(time, WOUND, RELOADED));
    this.stone.visible = size > 0.01;
    this.stone.scale.setScalar(Math.max(0.01, size));
  }
}

function armAngle(time: number): number {
  // Speeds up until it hits the crossbar, shivers, and is slowly wound back.
  if (time < RELEASE_SECONDS) return lerp(LOADED, THROWN, (time / RELEASE_SECONDS) ** 2);
  const stopped = THROWN + 0.17 * shiver(time - RELEASE_SECONDS, 40, 6);
  return lerp(stopped, LOADED, smoothstep(time, WIND_BACK, WOUND));
}

/** A shake that dies out, from the moment that `time` is 0. */
function shiver(time: number, speed: number, fading: number): number {
  return time > 0 && time < 2 ? Math.sin(time * speed) * Math.exp(-time * fading) : 0;
}

let basket: Vector3 | undefined;

/** Where the boulder leaves the basket of a catapult on this tile. */
export function releasePoint(tile: Vec2, heading: number): Vector3 {
  if (!basket) {
    const catapult = new Catapult();
    catapult.fire(0);
    catapult.update(null, RELEASE_SECONDS);
    basket = catapult.basket();
  }
  return basket
    .clone()
    .applyAxisAngle(up, -heading)
    .add(new Vector3(tile.x, 0, tile.y));
}

/** The height of its middle when it lies on the ground. */
const STONE_RADIUS = 0.17;
/** How far a boulder rises above a straight line. */
const ARC_HEIGHT = 1.25;
/** Radians per second. */
const TUMBLE_SPEED = 11;
const up = new Vector3(0, 1, 0);

export interface StoneThrow {
  /** Where the boulder leaves the catapult. */
  readonly start: Vector3;
  readonly to: Vec2;
  /** Seconds until it leaves the catapult. */
  readonly delay: number;
  /** Seconds in the air after that. */
  readonly duration: number;
  /** Called with where the boulder is, while it flies. */
  readonly onFly?: (at: Vector3) => void;
  /** Called with the point on the ground that it hit. */
  readonly onHit: (at: Vector3) => void;
}

/** A boulder tumbling through the air. */
export class StoneFlight implements Effect {
  readonly model = createBoulder();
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
    const { start, delay, duration, onFly, onHit } = this.plan;
    const flying = this.age - delay;
    this.model.visible = flying >= 0;
    const progress = clamp(flying / duration, 0, 1);
    this.model.position.lerpVectors(start, this.end, progress);
    this.model.position.y += ARC_HEIGHT * 4 * progress * (1 - progress);
    this.model.quaternion.setFromAxisAngle(this.axis, Math.max(0, flying) * TUMBLE_SPEED);
    if (flying >= 0) onFly?.(this.model.position);
    if (progress < 1) return true;
    onHit(this.end.clone().setY(0));
    return false;
  }
}

const crumbs: PuffKind = {
  shape: roundPuff,
  colors: [0xd9c7a2, 0xb9a783],
  size: 0.04,
  life: 0.35,
};
const chips: PuffKind = {
  shape: grit,
  colors: [colors.stone, colors.darkStone, colors.moss],
  size: 0.06,
  life: 0.75,
  gravity: 8,
};
const CHIPS = 11;

export const catapultLook: TowerLook = {
  create: () => new Catapult(),
  launch: (effects, { from, to, duration, splashRadius }) => {
    const trail = new Trail(crumbs, 0.14, 40, 0.04);
    // A frame that comes late leaves less time than the arm takes to swing.
    const delay = Math.min(RELEASE_SECONDS, duration / 2);
    effects.add(
      new StoneFlight({
        start: releasePoint(from, headingTo(from, to)),
        to,
        delay,
        duration: duration - delay,
        onFly: (at) => trail.follow(at),
        onHit: (at) => {
          trail.puffs.finish();
          effects.add(new DustCloud(at, splashRadius));
          effects.add(new Dent(at));
          const flying = new Puffs(chips, CHIPS);
          flying.burst(at, CHIPS, 1.7, 3.6);
          flying.finish();
          effects.add(flying);
        },
      }),
    );
    effects.add(trail.puffs);
  },
};
