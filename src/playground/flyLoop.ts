import { DinoModel } from '../render/dino';
import type { Figure } from './modelView';

const BEATS = 0.75;
/** Seconds that it walks, takes off, flies and lands again. */
const [WALKS, RISES, FLIES, LANDS] = [3, 1.2, 4, 1.4];

/** Nightwing on the spot, in the air. */
export function createFlight(): Figure {
  const dino = new DinoModel('nightwing');
  return {
    model: dino.model,
    animate: (time) => {
      dino.foldingWings?.fly(dino.model, time * BEATS, 1);
      dino.walk(0);
    },
  };
}

/** Nightwing walks, takes off, flies and lands, again and again. */
export function createTakeOff(speed: number): Figure {
  const dino = new DinoModel('nightwing');
  const round = WALKS + RISES + FLIES + LANDS;
  const animate = (time: number) => {
    const now = time % round;
    const rises = Math.min(1, Math.max(0, (now - WALKS) / RISES));
    const lands = Math.min(1, Math.max(0, (now - WALKS - RISES - FLIES) / LANDS));
    const share = rises - lands;
    // It starts with its wings up, so that the first beat lifts it.
    dino.foldingWings?.fly(
      dino.model,
      Math.max(0, now - WALKS) * BEATS,
      share * share * (3 - 2 * share),
    );
    dino.walk(time * speed);
  };
  return { model: dino.model, animate };
}
