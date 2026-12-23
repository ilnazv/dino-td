import { DinoModel } from '../render/dino';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

const SECONDS_BETWEEN_HITS = 1;

/** A dino walking on the spot that is hit again and again. */
export function createHitLoop({ id, speed }: EnemyDef, look: string): Figure {
  const dino = new DinoModel(id, look);
  const animate = (seconds: number) => {
    dino.walk(seconds * speed);
    // It walks for a moment before the first hit.
    const sinceHit =
      seconds < SECONDS_BETWEEN_HITS ? Number.POSITIVE_INFINITY : seconds % SECONDS_BETWEEN_HITS;
    dino.paint(false, sinceHit);
    dino.flinch(sinceHit);
  };
  return { model: dino.model, animate };
}
