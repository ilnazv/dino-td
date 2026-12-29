import { Group, MathUtils, type Object3D, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import { Dent, DustCloud, type Effect, type Effects } from '../effects';
import { grit, type PuffKind, Puffs, roundPuff, Trail } from '../puffs';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { colors } from './kit';
import { type Foot, headingTo, type Launch, overshoot, type TowerLook } from './look';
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

/** What sets one kind of catapult apart from another. */
export interface CatapultParts {
  /** What lies in the basket. */
  readonly load: () => Object3D;
  /** Added to the frame. */
  readonly extras?: () => Object3D;
  /** The whole machine jumps and slides back when it throws, instead of only shuddering. */
  readonly bucks?: boolean;
  /** Narrow, on the right (1) or left (-1) half of its tile, so that two fit side by side. */
  readonly half?: 1 | -1;
  /** How many times longer than usual it takes to wind back and load. It throws as fast as all others. */
  readonly pace?: number;
}

/** A log catapult that turns as a whole, and whose arm slams against the crossbar. */
export class Catapult implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly arm = new Group();
  private readonly stone = new Group();
  private readonly bucks: boolean;
  private readonly pace: number;
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor(
    { load, extras, bucks = false, half, pace = 1 }: CatapultParts = { load: createBoulder },
  ) {
    this.bucks = bucks;
    this.pace = pace;
    this.stone.name = 'stone';
    this.stone.add(load());
    this.stone.position.set(0.16, ARM - 0.02, 0);
    this.arm.add(createArm(), this.stone);
    this.arm.position.y = PIVOT_HEIGHT;
    this.body.add(createFrame(), this.arm);
    if (extras) this.body.add(extras());
    const place = new Group();
    place.add(this.body);
    if (half) {
      place.scale.set(0.94, 1, 0.66);
      place.position.set(0, 0.06, half * 0.27);
    }
    this.top.add(place);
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
    const after = Math.max(0, this.sinceShot - RELEASE_SECONDS);
    const time = Math.min(this.sinceShot, RELEASE_SECONDS) + after / this.pace;
    this.arm.rotation.z = armAngle(time);
    // The whole frame shudders when the arm hits the crossbar.
    if (this.bucks) buck(this.body, time - RELEASE_SECONDS);
    else this.body.rotation.z = -0.05 * shiver(time - 0.08, 34, 7);
    // Keeps the boulder upright while the arm swings.
    this.stone.rotation.z = -this.arm.rotation.z;
    // The next one drops into the basket and bounces a little.
    const size = time < RELEASE_SECONDS ? 1 : overshoot(smoothstep(time, WOUND, RELOADED));
    this.stone.visible = size > 0.01;
    this.stone.scale.setScalar(Math.max(0.01, size));
  }
}

/** Makes a machine jump and slide back. `time` is since its stone left, which must not move before that. */
export function buck(body: Object3D, time: number): void {
  const hop = 0.17 * Math.sin(Math.PI * clamp(time / 0.27, 0, 1));
  const slide = 0.14 * (smoothstep(time, 0, 0.15) - smoothstep(time, 0.8, 1.4));
  const height = 1 - 0.13 * shiver(time - 0.27, 20, 8);
  body.position.set(-slide, hop, 0);
  body.rotation.z = -0.3 * shiver(time, 12, 4.2);
  body.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));
}

/** How far a machine that bucks is wound: 1 is ready, 0 is thrown. */
export function windUp(time: number): number {
  if (time < RELEASE_SECONDS) return 1 - (time / RELEASE_SECONDS) ** 2;
  return lerp(0.08 * shiver(time - RELEASE_SECONDS, 30, 5), 1, smoothstep(time, 0.85, 1.55));
}

/** How big the load is that drops into such a machine once it is wound. */
export function loadSize(time: number): number {
  return time < RELEASE_SECONDS ? 1 : overshoot(smoothstep(time, 1.55, 1.8));
}

/** Finds where the part with this name is on such a machine, at the moment it throws. */
export function releaseFinder(create: () => TowerModel, name: string) {
  let found: Vector3 | undefined;
  return (tile: Foot, heading: number): Vector3 => {
    if (!found) {
      const machine = create();
      machine.fire(0);
      machine.update(null, RELEASE_SECONDS);
      machine.model.updateMatrixWorld(true);
      found = machine.model.getObjectByName(name)?.getWorldPosition(new Vector3()) ?? new Vector3();
    }
    return found
      .clone()
      .applyAxisAngle(up, -heading)
      .add(new Vector3(tile.x, tile.height ?? 0, tile.y));
  };
}

function armAngle(time: number): number {
  // Speeds up until it hits the crossbar, shivers, and is slowly wound back.
  if (time < RELEASE_SECONDS) return lerp(LOADED, THROWN, (time / RELEASE_SECONDS) ** 2);
  const stopped = THROWN + 0.17 * shiver(time - RELEASE_SECONDS, 40, 6);
  return lerp(stopped, LOADED, smoothstep(time, WIND_BACK, WOUND));
}

/** A shake that dies out, from the moment that `time` is 0. */
export function shiver(time: number, speed: number, fading: number): number {
  return time > 0 && time < 2 ? Math.sin(time * speed) * Math.exp(-time * fading) : 0;
}

const baskets = new Map<CatapultParts['half'], Vector3>();

/** Where the boulder leaves the basket of a catapult on this tile, or on one half of it. */
export function releasePoint(tile: Foot, heading: number, half?: 1 | -1): Vector3 {
  let basket = baskets.get(half);
  if (!basket) {
    const catapult = new Catapult({ load: createBoulder, ...(half && { half }) });
    catapult.fire(0);
    catapult.update(null, RELEASE_SECONDS);
    basket = catapult.basket();
    baskets.set(half, basket);
  }
  return basket
    .clone()
    .applyAxisAngle(up, -heading)
    .add(new Vector3(tile.x, tile.height ?? 0, tile.y));
}

/** The height of its middle when it lies on the ground. */
const STONE_RADIUS = 0.17;
/** How far a boulder rises above a straight line. One that is in the air for longer rises higher. */
const ARC_HEIGHT = 1.25;
const USUAL_SECONDS = 0.4;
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
  /** What flies, if not a boulder. It does not tumble by itself. */
  readonly model?: Object3D;
  /** Called with where it is and the share of its way it has gone, while it flies. */
  readonly onFly?: (at: Vector3, progress: number) => void;
  /** Called with the point on the ground that it hit. */
  readonly onHit: (at: Vector3) => void;
}

/** A boulder tumbling through the air, or something else that flies like one. */
export class StoneFlight implements Effect {
  readonly model: Object3D;
  private readonly plan: StoneThrow;
  private readonly end: Vector3;
  private readonly axis: Vector3;
  private readonly height: number;
  private age = 0;

  constructor(plan: StoneThrow) {
    this.plan = plan;
    this.model = plan.model ?? createBoulder();
    this.height = ARC_HEIGHT * Math.max(1, plan.duration / USUAL_SECONDS);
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
    this.model.position.y += this.height * 4 * progress * (1 - progress);
    if (!this.plan.model)
      this.model.quaternion.setFromAxisAngle(this.axis, Math.max(0, flying) * TUMBLE_SPEED);
    if (flying >= 0) onFly?.(this.model.position, progress);
    if (progress < 1) return true;
    onHit(this.end.clone().setY(0));
    return false;
  }
}

/** When and where a shot leaves a catapult, for `StoneFlight`. */
export function timing(
  { from, to, duration }: Launch,
  start = releasePoint(from, headingTo(from, to)),
) {
  // A frame that comes late leaves less time than the arm takes to swing.
  const delay = Math.min(RELEASE_SECONDS, duration / 2);
  return {
    start,
    to,
    delay,
    duration: duration - delay,
  };
}

export interface BoulderOptions {
  /** How many times as big as the first catapult's it is. */
  readonly size?: number;
  /** Where it leaves the machine, if that is not a catapult. */
  readonly start?: Vector3;
  /** Called with the point on the ground that it hit, to show more there. */
  readonly onHit?: (at: Vector3) => void;
}

/** Throws a boulder, which lands in a cloud of dust. */
export function launchBoulder(
  effects: Effects,
  shot: Launch,
  { size = 1, start, onHit }: BoulderOptions = {},
): void {
  const trail = new Trail({ ...crumbs, size: crumbs.size * size }, 0.14, 40, 0.04 * size);
  const flight = new StoneFlight({
    ...timing(shot, start),
    onFly: (at) => trail.follow(at),
    onHit: (at) => {
      trail.puffs.finish();
      effects.add(new DustCloud(at, shot.splashRadius));
      effects.add(new Dent(at, size));
      onHit?.(at);
      const count = Math.round(CHIPS * size);
      const flying = new Puffs({ ...chips, size: chips.size * size }, count);
      flying.burst(at, count, 1.7 * size, 3.6 * Math.sqrt(size));
      flying.finish();
      effects.add(flying);
    },
  });
  flight.model.scale.setScalar(size);
  effects.add(flight);
  effects.add(trail.puffs);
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
  launch: (effects, shot) => launchBoulder(effects, shot),
};
