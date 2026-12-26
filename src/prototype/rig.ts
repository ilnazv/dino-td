import { Group, type Object3D, Vector3 } from 'three';
import type { Effects } from '../render/effects';
import type { TowerModel } from '../render/tower';
import type { Launch } from '../render/towers/look';
import { Turntable } from '../render/turntable';
import type { Vec2 } from '../sim/types';

/** How far along its attack a tower is. Every look turns these numbers into its own motion. */
export interface ThrowPose {
  /** 1 is drawn back and ready, 0 is let go. A little beyond both is fine. */
  readonly draw: number;
  /** The size of the next shot, from 0 to 1. */
  readonly loaded: number;
  /** Radians forwards. */
  readonly lean: number;
  /** Tiles off the ground, and backwards. */
  readonly hop: number;
  readonly kick: number;
  /** Radians around, on top of aiming. */
  readonly twist: number;
  /** Its height, where 1 is normal. */
  readonly squash: number;
}

export interface ThrowRig {
  readonly still?: Object3D;
  /** Turns towards the target. Built aiming along +x. */
  readonly top: Object3D;
  /** Holds the next shot, which points along +x. */
  readonly muzzle: Object3D;
  pose(pose: ThrowPose, clock: number): void;
}

export interface ThrowLook {
  readonly name: string;
  readonly note: string;
  readonly create: () => ThrowRig;
}
export interface ThrowMove {
  readonly name: string;
  readonly note: string;
  /** `time` is seconds since it fired, and `clock` runs on for small idle movements. */
  readonly pose: (time: number, clock: number) => ThrowPose;
}
export interface ShotOption {
  readonly name: string;
  readonly note: string;
  /** Points along +x, around its middle. */
  readonly create: () => Object3D;
  readonly launch: (effects: Effects, shot: Launch, start: Vector3, release: number) => void;
}

export class ThrowTower implements TowerModel {
  readonly model = new Group();
  private readonly turntable = new Turntable();
  private readonly rig: ThrowRig;
  private readonly move: ThrowMove;
  private sinceShot = Number.POSITIVE_INFINITY;
  private clock = Math.random() * 10;

  constructor(look: ThrowLook, move: ThrowMove, shot: ShotOption) {
    this.rig = look.create();
    this.move = move;
    if (this.rig.still) this.model.add(this.rig.still);
    this.turntable.add(this.rig.top);
    this.model.add(this.turntable);
    this.rig.muzzle.add(shot.create());
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.turntable.turn(heading, seconds);
    this.sinceShot += seconds;
    this.clock += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.turntable.face(heading);
    this.sinceShot = 0;
    this.pose();
  }

  /** Where a shot leaves it, on its own tile. */
  releasePoint(heading: number, release: number): Vector3 {
    this.fire(heading);
    this.update(null, release);
    this.model.updateMatrixWorld(true);
    return this.rig.muzzle.getWorldPosition(new Vector3());
  }

  private pose(): void {
    const pose = this.move.pose(this.sinceShot, this.clock);
    this.rig.pose(pose, this.clock);
    this.rig.muzzle.visible = pose.loaded > 0.01;
    this.rig.muzzle.scale.setScalar(Math.max(0.01, pose.loaded));
  }
}

/** Moves a whole body as the pose says. */
export function carry(
  body: Object3D,
  { lean, hop, kick, twist, squash }: ThrowPose,
  height = 0,
): void {
  body.position.set(-kick, height + hop, 0);
  body.rotation.set(0, twist, -lean, 'YXZ');
  body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
}

export function group(...parts: Object3D[]): Group {
  const all = new Group();
  if (parts.length > 0) all.add(...parts);
  return all;
}

export const toScene = ({ x, y }: Vec2, height = 0) => new Vector3(x, height, y);
