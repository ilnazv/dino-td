import { Group } from 'three';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { Fall } from '../render/fall';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** How long it walks before it falls. */
const WALK_SECONDS = 0.7;

/** A dino that walks on the spot, falls and gets up again as a new one. */
export function createFallLoop({ kind, speed }: EnemyDef): Figure {
  const model = new Group();
  const effects = new Effects();
  model.add(effects.model);
  let dino = new DinoModel(kind);
  model.add(dino.model);

  let last = 0;
  let walked = 0;
  let side = 1;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    effects.update(seconds);
    if (walked < WALK_SECONDS) {
      walked += seconds;
      dino.walk(walked * speed);
      if (walked < WALK_SECONDS) return;
      effects.add(new Fall(dino.model, kind, side));
    } else if (effects.model.children.length === 0) {
      side = -side;
      walked = 0;
      dino = new DinoModel(kind);
      model.add(dino.model);
    }
  };
  return { model, animate };
}
