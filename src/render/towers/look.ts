import type { TowerStats } from '../../sim/stats';
import type { Vec2 } from '../../sim/types';
import type { Effects } from '../effects';
import type { TowerModel } from '../tower';

/** Where the dino is that a shot has to hit. */
export interface Aim extends Vec2 {
  /** Tiles above the ground, if it is in the air. */
  readonly height?: number;
}

/** Where a tower stands. */
export interface Foot extends Vec2 {
  /** Tiles above the ground, for one on a rock. */
  readonly height?: number;
}

/** The numbers of a tower, and what its looks need to know about where it stands. */
export interface DrawnStats extends TowerStats, Pick<Foot, 'height'> {}

/** What needs to be known about a shot to draw it. */
export interface Launch {
  /** Which of the tower's throwers threw it, counted from 0. */
  readonly thrower: number;
  readonly from: Foot;
  readonly to: Vec2;
  /** Seconds until it lands. */
  readonly duration: number;
  /** Tiles around the landing point that are hit, or 0 if it only hits its target. */
  readonly splashRadius: number;
  /** Tiles from the tower that it flies in a straight line through its target, or 0 if it stops there. */
  readonly lineLength: number;
  /** Where the target is now, or null once it is gone. */
  readonly follow: () => Aim | null;
}

/** The direction from one tile to another, in radians: 0 is +x, a quarter turn is +y. */
export function headingTo(from: Vec2, to: Vec2): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** Goes from 0 to 1, a little too far and back. */
export function overshoot(share: number): number {
  return 1 + 2.7 * (share - 1) ** 3 + 1.7 * (share - 1) ** 2;
}

/** Everything about how one kind of tower is drawn. */
export interface TowerLook {
  readonly create: (stats: DrawnStats) => TowerModel;
  /** Sends one of its shots on its way, and shows it landing. */
  readonly launch: (effects: Effects, shot: Launch) => void;
}
