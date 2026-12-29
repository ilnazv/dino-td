import { Group } from 'three';
import { breakCrust } from '../render/crust';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks in its crust and then without, before it gets a new one. */
const COVERED = 2;
const BARE = 5;

/** A dino that walks on the spot and loses its crust, again and again. */
export function createCrustLoop({ id, speed }: EnemyDef, look: string): Figure {
  const model = new Group();
  const effects = new Effects();
  let dino = new DinoModel(id, look);
  model.add(dino.model, effects.model);
  let last = 0;
  const animate = (time: number) => {
    const [before, now] = [last % (COVERED + BARE), time % (COVERED + BARE)];
    if (now < before) {
      model.remove(dino.model);
      dino = new DinoModel(id, look);
      model.add(dino.model);
    }
    if (now >= COVERED && !dino.isBare) breakCrust(dino, effects);
    dino.flinch(now - COVERED < 0 ? Number.POSITIVE_INFINITY : now - COVERED);
    dino.walk(time * speed);
    effects.update(time - last);
    last = time;
  };
  return { model, animate };
}
