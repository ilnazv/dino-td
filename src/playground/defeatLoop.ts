import { Group } from 'three';
import { DefeatShow } from '../render/defeat';
import { DinoModel } from '../render/dino';
import type { Defeat } from '../render/dinos/defeats';
import { Effects } from '../render/effects';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** How long it walks before it is defeated. */
const WALK_SECONDS = 0.7;

/** A dino that walks on the spot, is defeated and comes back as a new one. */
export function createDefeatLoop({ id, speed }: EnemyDef, look: string, defeat: Defeat): Figure {
  const model = new Group();
  const effects = new Effects();
  model.add(effects.model);
  let dino = new DinoModel(id, look);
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
      effects.add(new DefeatShow(dino, defeat, side));
    } else if (effects.model.children.length === 0) {
      side = -side;
      walked = 0;
      dino = new DinoModel(id, look);
      model.add(dino.model);
    }
  };
  return { model, animate };
}
