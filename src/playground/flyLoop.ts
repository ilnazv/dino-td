import { NightwingModel } from '../render/nightwing';
import type { Figure } from './modelView';

/** Tiles a second on foot, and beats of its wings a second. */
const [SPEED, BEATS] = [0.55, 0.75];
/** Seconds that it walks, takes off, flies and lands again. */
const [WALKS, RISES, FLIES, LANDS] = [3, 1.2, 4, 1.4];

/** Nightwing on the spot, on foot. */
export function createStalk(): Figure {
  const dino = new NightwingModel();
  return { model: dino.model, animate: (time) => dino.pose(time * SPEED, 0, 0) };
}

/** Nightwing on the spot, in the air. */
export function createFlight(): Figure {
  const dino = new NightwingModel();
  return { model: dino.model, animate: (time) => dino.pose(0, time * BEATS, 1) };
}

/** Nightwing walks, takes off, flies and lands, again and again. */
export function createTakeOff(): Figure {
  const dino = new NightwingModel();
  const round = WALKS + RISES + FLIES + LANDS;
  const animate = (time: number) => {
    const now = time % round;
    const rises = Math.min(1, Math.max(0, (now - WALKS) / RISES));
    const lands = Math.min(1, Math.max(0, (now - WALKS - RISES - FLIES) / LANDS));
    const share = rises - lands;
    // It starts with its wings up, so that the first beat lifts it.
    dino.pose(time * SPEED, Math.max(0, now - WALKS) * BEATS, share * share * (3 - 2 * share));
  };
  return { model: dino.model, animate };
}
