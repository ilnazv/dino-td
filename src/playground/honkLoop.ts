import { Group, MathUtils } from 'three';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { HonkRings } from '../render/honkRings';
import type { EnemyDef, Honk } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it honks, and in which it changes from one to the other. */
const WALK = 1.8;
const CHANGE = 0.18;

/** A dino that walks on the spot, stops and honks, again and again. */
export function createHonkLoop(
  { id, speed }: EnemyDef,
  look: string,
  { standsSeconds, radius }: Honk,
): Figure {
  const dino = new DinoModel(id, look);
  const effects = new Effects();
  const model = new Group().add(dino.model, effects.model);
  const round = WALK + standsSeconds;
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const [before, now] = [last % round, time % round];
    if (before < WALK && now >= WALK) effects.add(new HonkRings(dino.model.position, radius));
    effects.update(time - last);
    if (now < WALK) walked += (time - last) * speed;
    last = time;
    const share = Math.min(now - WALK, round - now) / CHANGE;
    dino.honk(MathUtils.clamp(share, 0, 1));
    dino.walk(walked);
  };
  return { model, animate };
}
