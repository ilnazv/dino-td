import { Group, MathUtils, type Object3D } from 'three';
import { PEOPLE_SIZE } from '../../../sizes';
import { createAimingArm, createBody, createHead } from '../../../towers/hunter';

/** A place on the ground. */
export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** How a worker holds itself, in radians. */
export interface Pose {
  /** Of the arms and what they hold, from pointing forwards to pointing up. */
  readonly lift: number;
  /** Of the whole body, forwards. */
  readonly lean?: number;
  /** Of the head, to its side. */
  readonly look?: number;
  /** Height above the ground. */
  readonly up?: number;
  /** Of what hangs from the hands, such as a bucket, to empty it. */
  readonly tip?: number;
}

const SIZE = 1.1 * PEOPLE_SIZE;
const SHOULDER = 0.4;
/** Tiles per second. */
const WALK = 2.1;

/** A villager who can walk about and work with something in both hands. */
export class Worker {
  readonly model = new Group();
  at: Spot;
  private readonly head = createHead();
  private readonly arms = [createAimingArm(), createAimingArm()] as const;
  private readonly hands = new Group();
  /** Radians on the ground, from +x towards +z. */
  private facing = 0;
  private walked = 0;
  private hanging: Object3D | null = null;

  constructor(at: Spot) {
    this.at = at;
    this.head.position.set(0.01, 0.47, 0);
    for (const [i, arm] of this.arms.entries()) {
      const side = i === 0 ? -1 : 1;
      arm.position.set(0, SHOULDER, side * 0.14);
      arm.rotation.y = side * 0.5;
    }
    this.hands.position.y = SHOULDER;
    this.model.add(createBody(), this.head, ...this.arms, this.hands);
    this.model.scale.setScalar(SIZE);
    this.pose({ lift: -0.9 });
  }

  /** Something that `hangs` stays upright however the hands are held. */
  hold(thing: Object3D | null, hangs = false): void {
    this.hands.clear();
    this.hanging = hangs ? thing : null;
    if (thing) this.hands.add(thing);
  }

  pose({ lift, lean = 0, look = 0, up = 0, tip = 0 }: Pose): void {
    for (const arm of this.arms) arm.rotation.z = lift;
    this.hands.rotation.z = lift;
    if (this.hanging) this.hanging.rotation.z = lean - lift + tip;
    this.head.rotation.y = look;
    this.model.rotation.set(0, -this.facing, -lean);
    this.model.position.set(this.at.x, up * PEOPLE_SIZE, this.at.z);
  }

  /** Lifts one arm on its own, such as to wipe its forehead. */
  liftOneArm(lift: number): void {
    this.arms[1].rotation.z = lift;
  }

  face({ x, z }: Spot, turn = 0): void {
    this.facing = Math.atan2(z - this.at.z, x - this.at.x) + turn;
  }

  /** Takes steps towards a spot, and returns whether it is there. `lift` is how it holds its arms. */
  walk(to: Spot, seconds: number, lift = -0.7): boolean {
    const [dx, dz] = [to.x - this.at.x, to.z - this.at.z];
    const distance = Math.hypot(dx, dz);
    if (distance < 0.01) return true;
    const share = Math.min(1, (WALK * seconds) / distance);
    this.face(to);
    this.at = { x: this.at.x + dx * share, z: this.at.z + dz * share };
    this.walked += WALK * seconds;
    const step = Math.sin(this.walked * 11);
    this.pose({ lift: lift + step * 0.06, lean: 0.08, up: 0.045 * Math.abs(step) });
    return share === 1;
  }

  /** Catches its breath. */
  rest(time: number): void {
    this.pose({ lift: -1.05, up: 0.012 * Math.sin(time * 5), look: 0.3 * Math.sin(time * 1.3) });
    if (time % 2.4 < 1.2) this.liftOneArm(1.25 + 0.15 * Math.sin(time * 14));
  }

  cheer(time: number): void {
    const jump = Math.abs(Math.sin(time * 8));
    this.pose({ lift: MathUtils.lerp(1.1, 1.7, jump), up: 0.2 * jump });
  }
}
