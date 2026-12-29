import { Group } from 'three';
import { spearThrower } from '../data/towers';
import { Dazed } from '../render/dazed';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { footAt, StompShadow, stompEffects } from '../render/stomp';
import { createTower } from '../render/tower';
import type { EnemyDef, Stomp } from '../sim/types';
import type { Figure } from './modelView';

const WALK = 1.6;
const WORKS = 0.8;
/** One in reach, and one that is safe. */
const NEAR = { x: 0.4, y: 1.8 };
const FAR = { x: -1.9, y: 2.4 };

/** A dino that walks on the spot, lifts a foot and stamps, again and again. That stops the tower in the shadow, and not the other. */
export function createStompLoop(def: EnemyDef, look: string, stomp: Stomp): Figure {
  const { raisesSeconds, radius, stopsSeconds } = stomp;
  const dino = new DinoModel(def.id, look);
  const [near, far] = [NEAR, FAR].map(({ x, y }) => {
    const tower = createTower(spearThrower.id, spearThrower);
    tower.model.position.set(x, 0, y);
    return tower;
  });
  if (!near || !far) throw new Error('No towers');
  const effects = new Effects();
  const model = new Group().add(dino.model, near.model, far.model, effects.model);
  const round = WALK + raisesSeconds + stopsSeconds + WORKS;
  let dazed: Dazed | null = null;
  let [last, walked, since] = [0, 0, -1];
  const animate = (time: number) => {
    const seconds = time - last;
    const before = since;
    last = time;
    since = (time % round) - WALK;
    const raises = since >= 0 && since < raisesSeconds;
    if (!raises) walked += seconds * def.speed;
    dino.stomp(footAt(since, raisesSeconds));
    dino.walk(walked);
    if (raises && before < 0) {
      const left = () => (since >= 0 && since < raisesSeconds ? 1 - since / raisesSeconds : null);
      effects.add(new StompShadow(dino.model.position, radius, left));
    }
    const stopped = since - raisesSeconds;
    if (stopped >= 0 && before < raisesSeconds && before >= 0) {
      for (const effect of stompEffects(dino.model.position, radius)) effects.add(effect);
      dazed = new Dazed(NEAR, 0);
      model.add(dazed.model);
    }
    const left = stopsSeconds - stopped;
    if (dazed && stopped >= 0 && left > 0) dazed.update(seconds, near.model, left);
    else if (dazed) {
      model.remove(dazed.model);
      dazed = null;
      near.model.rotation.z = 0;
    }
    near.update(null, dazed ? 0 : seconds);
    far.update(null, seconds);
    effects.update(seconds);
  };
  return { model, animate };
}
