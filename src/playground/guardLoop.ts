import { Group } from 'three';
import { compy } from '../data/enemies';
import { spearThrower } from '../data/towers';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { shieldHit } from '../render/shieldHit';
import { Shots } from '../render/tower';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds from one spear to the next, and that one flies. */
const EVERY = 0.7;
const FLIES = spearThrower.attack.flightTime;

/** A dino that walks on the spot next to a small one, and catches the spears that are meant for that. */
export function createGuardLoop({ id, speed }: EnemyDef, look: string): Figure {
  const model = new Group();
  const [effects, flying] = [new Effects(), new Shots()];
  const [dino, small] = [new DinoModel(id, look), new DinoModel(compy.id)];
  small.model.position.set(-0.1, 0, 0.62);
  model.add(dino.model, small.model, effects.model, flying.model);
  let last = 0;
  const animate = (time: number) => {
    dino.walk(time * speed);
    small.walk(time * speed);
    const [before, now] = [last % EVERY, time % EVERY];
    if (now < before) {
      flying.launch(spearThrower.id, {
        thrower: 0,
        from: { x: 1.7, y: 1.2 },
        to: { x: 0, y: 0 },
        duration: FLIES,
        splashRadius: 0,
        lineLength: 0,
        follow: () => ({ x: 0, y: 0 }),
      });
    }
    if (time > EVERY && before < FLIES && now >= FLIES && dino.look.shield)
      effects.add(shieldHit(dino.model, dino.look.shield));
    effects.update(time - last);
    flying.update(time - last);
    last = time;
  };
  return { model, animate };
}
