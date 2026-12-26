import { MathUtils } from 'three';
import { DinoModel } from '../render/dino';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it is hit, and in which it changes to a charge. */
const WALK = 1.5;
const CHANGE = 0.18;

/** A dino that walks on the spot, is hit and charges, again and again. */
export function createChargeLoop(
  { id, speed }: EnemyDef,
  look: string,
  { fasterPercent, seconds: charging }: { fasterPercent: number; seconds: number },
): Figure {
  const dino = new DinoModel(id, look);
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const now = time % (WALK + charging + 0.5);
    const share = MathUtils.clamp(Math.min(now - WALK, WALK + charging - now) / CHANGE, 0, 1);
    walked += (time - last) * speed * (1 + (share * fasterPercent) / 100);
    last = time;
    dino.charge(share);
    dino.walk(walked);
    const sinceHit = now < WALK ? Number.POSITIVE_INFINITY : now - WALK;
    dino.paint(null, sinceHit);
    dino.flinch(sinceHit);
  };
  return { model: dino.model, animate };
}
