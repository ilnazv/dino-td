import { Group } from 'three';
import { raptor } from '../data/enemies';
import { devourAt, lungeAt, Swallowed } from '../render/devour';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { turnTowards } from '../render/roar';
import type { Devouring, EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that both walk before it stops. */
const WALK = 1.6;
/** Where the prey walks, seen from the other. */
const PREY = { x: 1.25, y: 0.35 };

/** A dino that walks on the spot and snaps up a raptor beside it, again and again. */
export function createDevourLoop(def: EnemyDef, look: string, devours: Devouring): Figure {
  const { standsSeconds, bitesAfterSeconds } = devours;
  const dino = new DinoModel(def.id, look);
  const effects = new Effects();
  const model = new Group().add(dino.model, effects.model);
  let prey: DinoModel | null = null;
  let [last, walked, since] = [0, 0, -WALK];
  const animate = (time: number) => {
    const [seconds, before] = [time - last, since];
    last = time;
    since = (time % (WALK + standsSeconds)) - WALK;
    if (!prey && since < 0) {
      prey = new DinoModel(raptor.id);
      prey.model.position.set(PREY.x, 0, PREY.y);
      model.add(prey.model);
    }
    if (since < 0) walked += seconds;
    prey?.walk(walked * raptor.speed);
    const { turned, lunge, gulp } = devourAt(since, devours);
    const turn = turnTowards(0, Math.atan2(PREY.y, PREY.x), turned);
    dino.model.position.set(0, 0, 0);
    dino.model.rotation.y = -turn;
    lungeAt(dino, PREY, lunge);
    dino.devour(lunge, gulp);
    dino.walk(walked * def.speed + 0.25 * turn);
    if (prey && since >= bitesAfterSeconds && before < bitesAfterSeconds) {
      model.remove(prey.model);
      effects.add(new Swallowed(dino, prey));
      prey = null;
    }
    effects.update(seconds);
  };
  return { model, animate };
}
