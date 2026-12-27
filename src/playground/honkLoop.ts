import { Group, MathUtils, type Object3D, Vector3 } from 'three';
import { DinoModel } from '../render/dino';
import { type Effect, Effects } from '../render/effects';
import { HonkRings } from '../render/honkRings';
import { Spittle } from '../render/mud';
import type { Call, EnemyDef, Spit } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it honks, and in which it changes from one to the other. */
const WALK = 1.8;
const CHANGE = 0.18;

/** A dino that walks on the spot, stops and honks, again and again. */
export function createHonkLoop(
  def: EnemyDef,
  look: string,
  { standsSeconds, radius }: Pick<Call, 'standsSeconds' | 'radius'>,
): Figure {
  return createStopLoop(def, look, standsSeconds, {
    first: ({ position }) => new HonkRings(position, radius),
  });
}

/** One that stops to aim, and spits at a tower that stands where it looks. */
export function createSpitLoop(def: EnemyDef, look: string, { aimsSeconds }: Spit): Figure {
  return createStopLoop(def, look, aimsSeconds, {
    last: () => new Spittle(new Vector3(0.55, 0.95, 0), { x: 2, y: 0 }),
  });
}

/** What is seen as it stops, and as it goes on. */
interface Shows {
  readonly first?: (model: Object3D) => Effect;
  readonly last?: (model: Object3D) => Effect;
}

function createStopLoop(
  { id, speed }: EnemyDef,
  look: string,
  standsSeconds: number,
  { first, last: atEnd }: Shows,
): Figure {
  const dino = new DinoModel(id, look);
  const effects = new Effects();
  const model = new Group().add(dino.model, effects.model);
  const round = WALK + standsSeconds;
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const [before, now] = [last % round, time % round];
    if (first && before < WALK && now >= WALK) effects.add(first(dino.model));
    if (atEnd && now < before) effects.add(atEnd(dino.model));
    effects.update(time - last);
    if (now < WALK) walked += (time - last) * speed;
    last = time;
    const share = Math.min(now - WALK, round - now) / CHANGE;
    dino.honk(MathUtils.clamp(share, 0, 1));
    dino.walk(walked);
  };
  return { model, animate };
}
