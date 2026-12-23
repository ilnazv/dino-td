import type { Vector3 } from 'three';
import type { Vec2 } from '../sim/types';
import { RELEASE_SECONDS, releasePoint } from './catapult';
import { Burst, type Effects, stoneChips } from './effects';
import { SpearFlight } from './spear';
import { DustCloud, StoneFlight } from './stone';

/** What needs to be known about a shot to draw it. */
export interface Launch {
  readonly from: Vec2;
  readonly to: Vec2;
  /** Seconds from firing to landing. */
  readonly duration: number;
  /** Tiles around the landing point that are hit. Without it, the shot is a spear. */
  readonly splashRadius: number | undefined;
  /** Where the target is now, or null once it is gone. */
  readonly follow: () => Vec2 | null;
  readonly onSpearHit?: () => void;
}

/** The direction from one tile to another, in radians: 0 is +x, a quarter turn is +y. */
export function headingTo(from: Vec2, to: Vec2): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** Sends a spear or a stone on its way, and shows it landing. */
export function launch(effects: Effects, shot: Launch): void {
  const { from, to, duration, splashRadius, follow, onSpearHit } = shot;
  if (splashRadius === undefined) {
    const onHit = (at: Vector3) => {
      effects.add(new Burst(at));
      onSpearHit?.();
    };
    effects.add(new SpearFlight({ from, to, duration, follow, onHit }));
    return;
  }
  effects.add(
    new StoneFlight({
      start: releasePoint(from, headingTo(from, to)),
      to,
      delay: RELEASE_SECONDS,
      duration: duration - RELEASE_SECONDS,
      onHit: (at) => {
        effects.add(new DustCloud(at, splashRadius));
        effects.add(new Burst(at, stoneChips));
      },
    }),
  );
}
