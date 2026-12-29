import { Group } from 'three';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { besideDino, FallingSlab } from '../render/fallingSlab';
import { LoosePlate } from '../render/loosePlate';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks without any plates, before it gets them back. */
const BARE = 2;

/** A dino that walks on the spot and loses one plate or slab a second until none are left, again and again. */
export function createPlateLoop(
  { id, speed, sheds }: EnemyDef,
  look: string,
  plates: number,
): Figure {
  const model = new Group();
  const effects = new Effects();
  let dino = new DinoModel(id, look);
  model.add(dino.model, effects.model);
  let [last, round, left] = [0, 0, plates];
  const animate = (time: number) => {
    const length = plates + BARE;
    if (Math.floor(time / length) !== round) {
      round = Math.floor(time / length);
      left = plates;
      model.remove(dino.model);
      dino = new DinoModel(id, look);
      model.add(dino.model);
    }
    const now = time % length;
    dino.walk(time * speed);
    const lost = Math.min(plates, Math.floor(now));
    if (plates - lost < left) {
      left = plates - lost;
      for (const plate of dino.keepPlates(left)) {
        const { quaternion } = dino.model;
        const side = left % 2 === 0 ? 1 : -1;
        effects.add(
          sheds
            ? new FallingSlab(plate, besideDino(plate, quaternion, side))
            : new LoosePlate(plate, quaternion, side),
        );
      }
    }
    dino.flinch(lost === 0 ? Number.POSITIVE_INFINITY : now - lost);
    effects.update(time - last);
    last = time;
  };
  return { model, animate };
}
