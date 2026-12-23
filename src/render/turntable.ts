import { Group, MathUtils } from 'three';

/** How quickly it turns: the share of the way left shrinks by e this many times per second. */
const TURN_RATE = 14;

/** The part of a tower that turns towards its target. Its parts are built aiming along +x. */
export class Turntable extends Group {
  private placed = false;

  /** Turns towards a heading the short way round. A tower that was just built faces it at once. */
  turn(heading: number | null, seconds: number): void {
    if (heading !== null) {
      const turn = MathUtils.euclideanModulo(-heading - this.rotation.y + Math.PI, 2 * Math.PI);
      const share = this.placed ? 1 - Math.exp(-TURN_RATE * seconds) : 1;
      this.rotation.y += (turn - Math.PI) * share;
    }
    this.placed = true;
  }

  face(heading: number): void {
    this.rotation.y = -heading;
    this.placed = true;
  }
}
