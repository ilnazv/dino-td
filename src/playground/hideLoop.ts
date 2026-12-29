import { DinoModel } from '../render/dino';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that nobody sees it, and that something sticks to it. */
const [HIDDEN, MARKED] = [2.5, 1.5];

/** A dino that walks on the spot, hardly to be seen, until tar sticks to it for a while. */
export function createHideLoop({ id, speed }: EnemyDef, look: string): Figure {
  const dino = new DinoModel(id, look);
  const animate = (time: number) => {
    const isMarked = time % (HIDDEN + MARKED) >= HIDDEN;
    dino.hide(!isMarked);
    dino.paint(isMarked ? 'tar' : null);
    dino.walk(time * speed);
  };
  return { model: dino.model, animate };
}
