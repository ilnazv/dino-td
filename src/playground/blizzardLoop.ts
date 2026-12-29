import { Group, MathUtils } from 'three';
import { Snowstorm } from '../render/blizzard';
import { DinoModel } from '../render/dino';
import type { Blizzard, EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it raises one, in which its pose changes, and that the air is clear afterwards. */
const [WALK, CHANGE, CLEAR] = [1.6, 0.25, 1.5];
/** Tiles of ground in the storm. */
const GROUND = 16;

/** A dino that walks on the spot, spreads its arms and lets a blizzard blow, again and again. */
export function createBlizzardLoop(
  { id, speed }: EnemyDef,
  look: string,
  { standsSeconds, seconds: blows }: Blizzard,
): Figure {
  const dino = new DinoModel(id, look);
  const storm = new Snowstorm(GROUND, GROUND);
  const model = new Group().add(dino.model, storm.model);
  const stood = WALK + standsSeconds;
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const seconds = time - last;
    const now = time % (WALK + blows + CLEAR);
    if (now < WALK || now >= stood) walked += seconds * speed;
    dino.honk(MathUtils.clamp(Math.min(now - WALK, stood - now) / CHANGE, 0, 1));
    dino.walk(walked);
    storm.update(seconds, now >= WALK && now < WALK + blows);
    last = time;
  };
  return { model, animate };
}
