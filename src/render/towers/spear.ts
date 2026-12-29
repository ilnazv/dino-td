import { type BufferGeometry, Group, MathUtils, Matrix4, type Object3D, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import type { Effect, Effects } from '../effects';
import { Flash, type PuffKind, Puffs, roundPuff, splinter, Trail } from '../puffs';
import { DINO_MIDDLE, PEOPLE_SIZE } from '../sizes';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { Crew } from './crew';
import {
  createAimingArm,
  createBody,
  createHead,
  createLookout,
  createSpear,
  createThrowingArm,
  PLATFORM,
} from './hunter';
import { colors, Kit } from './kit';
import { type Aim, type Foot, headingTo, type Launch, overshoot, type TowerLook } from './look';

const { clamp, lerp, smoothstep } = MathUtils;

/** Moments after a throw, in seconds. The whole cycle fits between two throws. */
export const RELEASE_SECONDS = 0.05;
const SWUNG = 0.07;
const PULL_BACK = 0.14;
const LANDED = 0.2;
const NEW_SPEAR = 0.2;
const ARMED = 0.38;
const LEAN_BACK = 0.3;
const READY = 0.46;

/** Angles of the throwing arm from upright, in radians. Positive leans back. */
const COCKED = 1.16;
const THROWN = -1.68;
/** The arm is held away from the head, so that the spear can be seen. */
const ARM_ASIDE = 0.5;
/** Angles of the whole body, in radians. Positive leans forwards. */
const LUNGE = 0.46;
const WIND_UP = -0.14;
const HOP_HEIGHT = 0.11;
const STEP_FORWARD = 0.09;
/** How a frightened hunter leans forwards, how much lower he gets, and where his arms go: over his head. */
const CROUCH = 0.34;
const LOWER = 0.38;
const HANDS_UP = -0.12;
const ARM_IN = 0.42;
/** The hunter is a little larger than life, to be seen from the game's camera. */
const HUNTER_SCALE = 1.12;

/** A hunter who throws spears with the whole body, as high as if on a lookout. */
export class Hunter implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly head = new Group();
  private readonly throwing = new Group();
  private readonly aiming = new Group();
  private readonly spear = new Group();
  private sinceThrow = Number.POSITIVE_INFINITY;
  /** Runs on, for small movements while there is nothing to do. */
  private clock = 0;
  private ducks = 0;

  /** `load` lies in the hand. `pace` is how many times longer than usual a throw takes. */
  constructor(
    load: () => Object3D = createSpear,
    private readonly pace = 1,
  ) {
    this.head.add(createHead());
    this.head.position.set(0.01, 0.47, 0);
    this.aiming.add(createAimingArm());
    this.aiming.position.set(0, 0.4, -0.14);
    this.spear.name = 'spear';
    this.spear.add(load());
    this.spear.position.set(0.06, 0.27, 0.02);
    this.throwing.add(createThrowingArm(), this.spear);
    this.throwing.position.set(0, 0.41, 0.16);
    this.body.add(createBody(), this.head, this.aiming, this.throwing);
    this.top.add(this.body);
    this.top.position.y = PLATFORM + 0.03;
    this.top.scale.setScalar(HUNTER_SCALE);
    this.model.add(this.top);
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.sinceThrow += seconds;
    this.clock += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.sinceThrow = 0;
    this.pose();
  }

  duck(share: number): void {
    this.ducks = share;
    this.pose();
  }

  /** Where the hand is now, as seen from the middle of the tower. */
  hand(): Vector3 {
    this.model.updateMatrixWorld(true);
    return this.model.worldToLocal(this.spear.getWorldPosition(new Vector3()));
  }

  private pose(): void {
    const { body, head, throwing, aiming, spear, clock, ducks } = this;
    const time = this.sinceThrow / this.pace;
    // How far the arm is drawn back: 1 is ready, 0 is thrown.
    const drawn =
      time < PULL_BACK ? 1 - smoothstep(time, 0, SWUNG) : smoothstep(time, PULL_BACK, READY - 0.02);
    const lunge = smoothstep(time, 0, SWUNG) - smoothstep(time, 0.16, ARMED);
    const windUp =
      time < LEAN_BACK ? 1 - smoothstep(time, 0, SWUNG) : smoothstep(time, LEAN_BACK, READY);
    const lean = lerp(LUNGE * lunge + WIND_UP * windUp, CROUCH, ducks);

    body.rotation.z = -lean;
    body.position.x = STEP_FORWARD * lunge;
    body.position.y = HOP_HEIGHT * Math.sin(Math.PI * clamp(time / LANDED, 0, 1));
    // Gives way when landing, and breathes.
    const height =
      (1 - 0.12 * wobble(time - LANDED) + 0.02 * Math.sin(clock * 3)) * (1 - LOWER * ducks);
    body.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));

    const arm = lerp(lerp(THROWN, COCKED, drawn), HANDS_UP, ducks);
    throwing.rotation.set(lerp(ARM_ASIDE, -ARM_IN, ducks), 0, arm, 'ZXY');
    aiming.rotation.set(ARM_IN * ducks, 0, lerp(lerp(-1.4, 0.24, drawn), HANDS_UP, ducks), 'ZXY');
    head.rotation.set(0.05 * Math.sin(clock * 1.3), 0.12 * Math.sin(clock * 0.9), lean * 0.7);

    // Keeps the spear level while body and arm lean.
    spear.quaternion.setFromEuler(throwing.rotation).invert();
    spear.quaternion.multiply(body.quaternion.clone().invert());
    const grown = overshoot(smoothstep(time, NEW_SPEAR, ARMED));
    spear.visible = grown > 0.01 && ducks < 0.5;
    spear.scale.setScalar(Math.max(0.01, grown));
  }
}

/** A shake that dies out, from the moment that `time` is 0. */
function wobble(time: number): number {
  return time > 0 && time < 1 ? Math.sin(time * 26) * Math.exp(-time * 13) : 0;
}

let hand: Vector3 | undefined;

/** Where the spear leaves the hand of a hunter on this tile. */
export function releasePoint(tile: Foot, heading: number): Vector3 {
  if (!hand) {
    const hunter = new Hunter();
    hunter.fire(0);
    hunter.update(null, RELEASE_SECONDS);
    hand = hunter.hand();
  }
  return hand
    .clone()
    .applyAxisAngle(up, -heading)
    .add(new Vector3(tile.x, tile.height ?? 0, tile.y));
}

/** Where a shot heads until it follows its target. Dinos do not get smaller with the towers and their shots. */
export const END_HEIGHT = DINO_MIDDLE / PEOPLE_SIZE;
/** How far a spear rises above a straight line. */
const ARC_HEIGHT = 0.16;

const facing = new Matrix4();
const origin = new Vector3();
const up = new Vector3(0, 1, 0);

export interface SpearThrow {
  /** Where the spear leaves the hand. */
  readonly start: Vector3;
  readonly to: Vec2;
  /** Seconds until it leaves the hand. */
  readonly delay: number;
  /** Seconds in the air after that. */
  readonly duration: number;
  /** Where the target is now, so that the spear meets it, or null once it is gone. */
  readonly follow: () => Aim | null;
  /** What flies, if not a spear. It points along +x. */
  readonly model?: Object3D;
  /** Called with where the spear is, while it flies. */
  readonly onFly?: (at: Vector3) => void;
  readonly onHit: (at: Vector3) => void;
}

/** A spear in the air. */
export class SpearFlight implements Effect {
  /** Faces +z, as `Object3D`s do. */
  readonly model = new Group();
  private readonly end: Vector3;
  private readonly plan: SpearThrow;
  private age = 0;

  constructor(plan: SpearThrow) {
    this.plan = plan;
    this.end = new Vector3(plan.to.x, END_HEIGHT, plan.to.y);
    const spear = plan.model ?? createSpear();
    spear.rotation.y = -Math.PI / 2;
    this.model.add(spear);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { delay, duration, follow, onFly, onHit } = this.plan;
    const target = follow();
    if (target) this.end.set(target.x, target.height ?? END_HEIGHT, target.y);
    const flying = this.age - delay;
    this.model.visible = flying >= 0;
    const progress = clamp(flying / duration, 0, 1);
    this.model.position.copy(this.pointAt(progress));
    const ahead = this.pointAt(progress + 0.01).sub(this.pointAt(progress - 0.01));
    // `Object3D.lookAt` expects a place in the scene, and this may be inside a group that has moved.
    this.model.quaternion.setFromRotationMatrix(facing.lookAt(ahead, origin, up));
    if (flying >= 0) onFly?.(this.model.position);
    if (progress < 1) return true;
    onHit(this.end);
    return false;
  }

  private pointAt(progress: number): Vector3 {
    const point = this.plan.start.clone().lerp(this.end, progress);
    point.y += ARC_HEIGHT * 4 * progress * (1 - progress);
    return point;
  }
}

const streak: PuffKind = {
  shape: roundPuff,
  colors: [0xfffbe6, 0xf6ead0],
  size: 0.026,
  life: 0.16,
  bright: true,
};
const splinters: PuffKind = {
  shape: splinter,
  colors: [colors.paleWood, colors.cut, colors.darkWood],
  size: 0.04,
  life: 0.45,
  gravity: 7,
};
let star: BufferGeometry | undefined;

/** A white and yellow star that flares up at a hit. */
export function flare(at: Vector3, size: number): Flash {
  star ??= createStar();
  return new Flash(at, star, size);
}

/** Six points, long and short by turns. */
function createStar(): BufferGeometry {
  const kit = new Kit().around(6, (ray, i) => {
    for (const tilt of [0.55, -0.55]) {
      const color = i % 2 ? 0xffe9a8 : 0xffffff;
      ray.cone([0, 0, 0], 0.22, i % 2 ? 1 : 0.7, color, [0, 0, -Math.PI / 2 + tilt], 4);
    }
  });
  return kit.build();
}

/** Where a hunter stands who shares a tower, and how big it is. */
export interface Place {
  /** From the middle of the tower. */
  readonly at: Vector3;
  readonly scale: number;
}

const ALONE: Place = { at: new Vector3(), scale: 1 };

/** What is thrown, and what it leaves in the air and where it hits. */
export interface Ammo {
  readonly create: () => Object3D;
  readonly streak: { readonly kind: PuffKind; readonly spacing: number; readonly stray?: number };
  readonly chips: PuffKind;
}

const flint: Ammo = {
  create: createSpear,
  streak: { kind: streak, spacing: 0.06 },
  chips: splinters,
};
const CHIPS = 9;

/** Throws the spear of a hunter who stands at `place`. */
export function launchSpear(
  effects: Effects,
  shot: Launch,
  {
    place = ALONE,
    ammo = flint,
    pace = 1,
  }: { readonly place?: Place; readonly ammo?: Ammo; readonly pace?: number } = {},
): void {
  const { from, to, duration, follow } = shot;
  const { kind, spacing, stray } = ammo.streak;
  const trail = new Trail(kind, spacing, 90, stray);
  // A frame that comes late leaves less time than the arm takes to swing.
  const delay = Math.min(RELEASE_SECONDS * pace, duration / 2);
  const hand = releasePoint({ x: 0, y: 0 }, headingTo(from, to)).multiplyScalar(place.scale);
  effects.add(
    new SpearFlight({
      model: ammo.create(),
      start: hand.add(place.at).add(new Vector3(from.x, from.height ?? 0, from.y)),
      to,
      delay,
      duration: duration - delay,
      follow,
      onFly: (at) => trail.follow(at),
      onHit: (at) => {
        trail.puffs.finish();
        effects.add(flare(at, 0.3));
        const chips = new Puffs(ammo.chips, CHIPS);
        chips.burst(at, CHIPS, 1.5, 2);
        chips.finish();
        effects.add(chips);
      },
    }),
  );
  effects.add(trail.puffs);
}

export const spearLook: TowerLook = {
  create: () => new Crew([new Hunter()], { still: [createLookout()] }),
  launch: (effects, shot) => launchSpear(effects, shot),
};
