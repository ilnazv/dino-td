import { Group, MathUtils } from 'three';
import { eatenAt, peckAt, Skeleton } from '../render/bones';
import { DinoModel } from '../render/dino';
import type { EnemyDef, Scavenging } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks from one meal to the next, in which it grows, and in which the next bones come up. */
const WALK = 1.6;
const GROWS = 0.35;
const RISES = 0.5;

/** A dino that walks on the spot, eats bones that come its way and grows, until it is full and starts again. */
export function createEatLoop(
  { id, speed }: EnemyDef,
  look: string,
  { eatsSeconds, reach, biggerPercent, most }: Scavenging,
): Figure {
  const dino = new DinoModel(id, look);
  const bones = new Skeleton(dino.look.scale);
  const model = new Group().add(dino.model, bones.model);
  const round = WALK + eatsSeconds;
  const animate = (time: number) => {
    const meal = Math.floor(time / round);
    const now = time % round;
    const eaten = meal % (most + 1);
    const since = Math.max(0, now - WALK);
    const before = eaten === 0 ? 0 : eaten - 1;
    const grown = MathUtils.lerp(before, eaten, Math.min(1, now / GROWS));
    dino.grow(1 + (grown * biggerPercent) / 100);
    // Full, it walks past no more bones.
    const isFull = eaten === most;
    dino.eat(isFull || since === 0 ? 0 : peckAt(since, eatsSeconds - since));
    dino.walk((meal * WALK + (isFull ? now : Math.min(now, WALK))) * speed);
    bones.model.position.x = reach + 0.1 + Math.max(0, WALK - now) * speed;
    const up = MathUtils.clamp((now - WALK + 2 * RISES) / RISES, 0, 1);
    bones.show(isFull ? 0 : Math.min(up, eatenAt(since / eatsSeconds)));
  };
  return { model, animate };
}
