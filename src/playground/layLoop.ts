import { Group } from 'three';
import { DinoModel } from '../render/dino';
import { crouchAt, EggPile, LAY_SECONDS, PILE_BEHIND } from '../render/eggs';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it lays, and in which it leaves the pile behind. */
const [BEFORE, AFTER] = [1.5, 3];

/** A dino that walks on the spot, stops, lays a pile of eggs and walks on, again and again. */
export function createLayLoop({ id, speed }: EnemyDef, look: string): Figure {
  const dino = new DinoModel(id, look);
  const pile = new EggPile();
  const model = new Group().add(dino.model, pile.model);
  const animate = (time: number) => {
    const rounds = Math.floor(time / (BEFORE + LAY_SECONDS + AFTER));
    const now = time - rounds * (BEFORE + LAY_SECONDS + AFTER);
    const laying = now - BEFORE;
    const away = Math.max(0, laying - LAY_SECONDS);
    dino.lay(crouchAt(laying));
    dino.walk((rounds * (BEFORE + AFTER) + Math.min(now, BEFORE) + away) * speed);
    pile.lay(laying);
    pile.model.position.x = -PILE_BEHIND - away * speed;
  };
  return { model, animate };
}
