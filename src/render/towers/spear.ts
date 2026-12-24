import { BoxGeometry, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import { Burst, type Effect } from '../effects';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import {
  createAimingArm,
  createBody,
  createHead,
  createLookout,
  createThrowingArm,
  PLATFORM,
} from './hunter';
import { headingTo, type TowerLook } from './look';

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
/** The hunter is a little larger than life, to be seen from the game's camera. */
const HUNTER_SCALE = 1.12;

/** A hunter on a wooden lookout, who throws spears with the whole body. */
export class SpearThrower implements TowerModel {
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

  constructor() {
    this.head.add(createHead());
    this.head.position.set(0.01, 0.47, 0);
    this.aiming.add(createAimingArm());
    this.aiming.position.set(0, 0.4, -0.14);
    this.spear.name = 'spear';
    const held = createSpear();
    held.rotation.y = Math.PI / 2;
    this.spear.add(held);
    this.spear.position.set(0.06, 0.27, 0.02);
    this.throwing.add(createThrowingArm(), this.spear);
    this.throwing.position.set(0, 0.41, 0.16);
    this.body.add(createBody(), this.head, this.aiming, this.throwing);
    this.top.add(this.body);
    this.top.position.y = PLATFORM + 0.03;
    this.top.scale.setScalar(HUNTER_SCALE);
    this.model.add(createLookout(), this.top);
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

  /** Where the hand is now, as seen from the middle of the tower. */
  hand(): Vector3 {
    this.model.updateMatrixWorld(true);
    return this.model.worldToLocal(this.spear.getWorldPosition(new Vector3()));
  }

  private pose(): void {
    const { body, head, throwing, aiming, spear, clock, sinceThrow: time } = this;
    // How far the arm is drawn back: 1 is ready, 0 is thrown.
    const drawn =
      time < PULL_BACK ? 1 - smoothstep(time, 0, SWUNG) : smoothstep(time, PULL_BACK, READY - 0.02);
    const lunge = smoothstep(time, 0, SWUNG) - smoothstep(time, 0.16, ARMED);
    const windUp =
      time < LEAN_BACK ? 1 - smoothstep(time, 0, SWUNG) : smoothstep(time, LEAN_BACK, READY);
    const lean = LUNGE * lunge + WIND_UP * windUp;

    body.rotation.z = -lean;
    body.position.x = STEP_FORWARD * lunge;
    body.position.y = HOP_HEIGHT * Math.sin(Math.PI * clamp(time / LANDED, 0, 1));
    // Gives way when landing, and breathes.
    const height = 1 - 0.12 * wobble(time - LANDED) + 0.02 * Math.sin(clock * 3);
    body.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));

    throwing.rotation.set(ARM_ASIDE, 0, lerp(THROWN, COCKED, drawn), 'ZXY');
    aiming.rotation.z = lerp(-1.4, 0.24, drawn);
    head.rotation.set(0.05 * Math.sin(clock * 1.3), 0.12 * Math.sin(clock * 0.9), lean * 0.7);

    // Keeps the spear level while body and arm lean.
    spear.quaternion.setFromEuler(throwing.rotation).invert();
    spear.quaternion.multiply(body.quaternion.clone().invert());
    const grown = overshoot(smoothstep(time, NEW_SPEAR, ARMED));
    spear.visible = grown > 0.01;
    spear.scale.setScalar(Math.max(0.01, grown));
  }
}

/** Goes from 0 to 1, a little too far and back. */
function overshoot(share: number): number {
  return 1 + 2.7 * (share - 1) ** 3 + 1.7 * (share - 1) ** 2;
}

/** A shake that dies out, from the moment that `time` is 0. */
function wobble(time: number): number {
  return time > 0 && time < 1 ? Math.sin(time * 26) * Math.exp(-time * 13) : 0;
}

let hand: Vector3 | undefined;

/** Where the spear leaves the hand of a hunter on this tile. */
export function releasePoint(tile: Vec2, heading: number): Vector3 {
  if (!hand) {
    const hunter = new SpearThrower();
    hunter.fire(0);
    hunter.update(null, RELEASE_SECONDS);
    hand = hunter.hand();
  }
  return hand
    .clone()
    .applyAxisAngle(up, -heading)
    .add(new Vector3(tile.x, 0, tile.y));
}

/** Roughly the middle of a dino. */
const END_HEIGHT = 0.42;
/** How far a spear rises above a straight line. */
const ARC_HEIGHT = 0.16;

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
  /** Where the spear leaves the hand. */
  readonly start: Vector3;
  readonly to: Vec2;
  /** Seconds until it leaves the hand. */
  readonly delay: number;
  /** Seconds in the air after that. */
  readonly duration: number;
  /** Where the target is now, so that the spear meets it, or null once it is gone. */
  readonly follow: () => Vec2 | null;
  readonly onHit: (at: Vector3) => void;
}

/** A spear in the air. */
export class SpearFlight implements Effect {
  readonly model = createSpear();
  private readonly end: Vector3;
  private readonly plan: SpearThrow;
  private age = 0;

  constructor(plan: SpearThrow) {
    this.plan = plan;
    this.end = new Vector3(plan.to.x, END_HEIGHT, plan.to.y);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { delay, duration, follow, onHit } = this.plan;
    const target = follow();
    if (target) this.end.set(target.x, END_HEIGHT, target.y);
    const flying = this.age - delay;
    this.model.visible = flying >= 0;
    const progress = clamp(flying / duration, 0, 1);
    this.model.position.copy(this.pointAt(progress));
    const ahead = this.pointAt(progress + 0.01).sub(this.pointAt(progress - 0.01));
    // `Object3D.lookAt` expects a place in the scene, and this may be inside a group that has moved.
    this.model.quaternion.setFromRotationMatrix(facing.lookAt(ahead, origin, up));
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

export const spearLook: TowerLook = {
  create: () => new SpearThrower(),
  launch: (effects, { from, to, duration, follow }) => {
    // A frame that comes late leaves less time than the arm takes to swing.
    const delay = Math.min(RELEASE_SECONDS, duration / 2);
    effects.add(
      new SpearFlight({
        start: releasePoint(from, headingTo(from, to)),
        to,
        delay,
        duration: duration - delay,
        follow,
        onHit: (at) => effects.add(new Burst(at)),
      }),
    );
  },
};
