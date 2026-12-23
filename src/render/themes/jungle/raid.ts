import { MathUtils } from 'three';
import type { PathPoint } from '../../../sim/path';
import type { DinoModel } from '../../dino';
import type { Effect } from '../../effects';
import { besideRoad, EXIT_WALK, GROUND_LEVEL } from './jungleLayout';

/** Something to attack: where to stand for it, in tiles along the road and aside from it. */
export interface Visit {
  readonly x: number;
  readonly z: number;
  readonly hit: () => void;
}

interface Stop {
  readonly x: number;
  readonly z: number;
  readonly hit?: () => void;
}

/** An attack is a jump forward and back, which hits when it is furthest. */
const LUNGE_SECONDS = 0.4;
const LUNGE_TILES = 0.35;
/** How much faster than before a dino runs off once it has nothing left to attack. */
const FLEE = 1.5;
/** Radians per second. */
const TURN = 9;

/**
 * A dino that got through. It walks along the road, leaves it for each thing it attacks, and then runs
 * off into the jungle behind the village.
 */
export class Raid implements Effect {
  readonly model;
  /** Whether it has left the village. */
  over = false;
  private readonly dino: DinoModel;
  private readonly exit: PathPoint;
  private readonly speed: number;
  private readonly attacks: boolean;
  private readonly route: Stop[];
  private x = 0;
  private z = 0;
  /** Its direction compared to the road's. */
  private turned = 0;
  /** Tiles walked along the whole path, so that its steps carry on without a jump. */
  private walked: number;
  /** Seconds since its attack began, or null while it walks. */
  private attack: number | null = null;

  /** Takes over the dino where the path ends. `speed` is in tiles per second. */
  constructor(
    dino: DinoModel,
    speed: number,
    exit: PathPoint,
    walked: number,
    visits: readonly Visit[] = [],
  ) {
    this.dino = dino;
    this.model = dino.model;
    this.speed = speed;
    this.exit = exit;
    this.walked = walked;
    this.attacks = visits.length > 0;
    const inOrder = [...visits].sort((a, b) => a.x - b.x);
    this.route = inOrder.flatMap(({ x, z, hit }) => [
      { x, z: 0 },
      { x, z, hit },
      { x, z: 0 },
    ]);
    this.route.push({ x: EXIT_WALK, z: 0 });
    this.place(0);
  }

  update(seconds: number): boolean {
    let left = seconds;
    while (left > 0 && this.route.length > 0) {
      left = this.attack === null ? this.walk(left) : this.lunge(this.attack, left);
    }
    this.turn(seconds);
    const lunge = Math.sin(Math.PI * Math.min(1, (this.attack ?? 0) / LUNGE_SECONDS));
    this.place(lunge * LUNGE_TILES);
    this.over = this.route.length === 0;
    return !this.over;
  }

  /** Walks to the next stop at most, and returns the seconds that are left then. */
  private walk(seconds: number): number {
    const [stop] = this.route;
    if (!stop) return 0;
    const flees = this.attacks && this.route.length === 1;
    const speed = this.speed * (flees ? FLEE : 1);
    const distance = Math.hypot(stop.x - this.x, stop.z - this.z);
    const step = Math.min(distance, speed * seconds);
    const share = distance === 0 ? 1 : step / distance;
    this.x = MathUtils.lerp(this.x, stop.x, share);
    this.z = MathUtils.lerp(this.z, stop.z, share);
    this.walked += step;
    if (step < distance) return 0;
    if (stop.hit) this.attack = 0;
    else this.route.shift();
    return seconds - step / speed;
  }

  private lunge(age: number, seconds: number): number {
    const next = Math.min(LUNGE_SECONDS, age + seconds);
    if (age < LUNGE_SECONDS / 2 && next >= LUNGE_SECONDS / 2) this.route[0]?.hit?.();
    this.attack = next;
    if (next === LUNGE_SECONDS) {
      this.attack = null;
      this.route.shift();
    }
    // Not `seconds` minus what was used: rounding could leave a crumb of time that is never used up.
    return Math.max(0, age + seconds - LUNGE_SECONDS);
  }

  /** Turns towards the next stop. It keeps facing what it attacks. */
  private turn(seconds: number): void {
    const [stop] = this.route;
    if (!stop || this.attack !== null) return;
    const [dx, dz] = [stop.x - this.x, stop.z - this.z];
    if (Math.hypot(dx, dz) < 0.01) return;
    const difference = Math.atan2(dz, dx) - this.turned;
    const shortest = MathUtils.euclideanModulo(difference + Math.PI, 2 * Math.PI) - Math.PI;
    this.turned += MathUtils.clamp(shortest, -TURN * seconds, TURN * seconds);
  }

  private place(ahead: number): void {
    const x = this.x + Math.cos(this.turned) * ahead;
    const at = besideRoad(this.exit, x, this.z + Math.sin(this.turned) * ahead);
    // The map is a raised board, so it steps down at the edge.
    const down = GROUND_LEVEL * MathUtils.smoothstep(x, 0.4, 0.8);
    this.model.position.set(at.x, down, at.y);
    this.model.rotation.y = -(this.exit.heading + this.turned);
    this.dino.walk(this.walked);
  }
}
