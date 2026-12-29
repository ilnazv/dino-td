import { Group } from 'three';
import { spearThrower } from '../data/towers';
import { IceSpikes, rakeAt } from '../render/claws';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { IceBlock } from '../render/ice';
import { createTower } from '../render/tower';
import type { Claws, EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it raises its claws, and that the towers are shown free. */
const [WALK, FREE] = [1.4, 1];
const TOWERS = [
  { x: 2.6, y: 0.8 },
  { x: 1.7, y: -1.7 },
];

/** A dino that walks on the spot and drags its claws through the ground, so that spikes of ice run to two towers. */
export function createClawsLoop({ id, speed }: EnemyDef, look: string, claws: Claws): Figure {
  const model = new Group();
  const effects = new Effects();
  const dino = new DinoModel(id, look);
  model.add(dino.model, effects.model);
  const strikes = WALK + claws.strikesAfterSeconds;
  const targets = TOWERS.map((tile) => {
    const { model: shape } = createTower(spearThrower.id, spearThrower);
    shape.position.set(tile.x, 0, tile.y);
    model.add(shape);
    const runs = Math.hypot(tile.x, tile.y) / claws.tilesPerSecond;
    return { tile, runs, ice: null as IceBlock | null };
  });
  const round = strikes + claws.seconds + FREE + 1;
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const seconds = time - last;
    const [before, now] = [last % round, time % round];
    if (before < strikes && now >= strikes)
      for (const { tile, runs } of targets) effects.add(new IceSpikes({ x: 0, y: 0 }, tile, runs));
    for (const target of targets) {
      const left = strikes + target.runs + claws.seconds - now;
      const isFrozen = left > 0 && left <= claws.seconds;
      if (isFrozen && !target.ice) {
        target.ice = new IceBlock(target.tile);
        model.add(target.ice.model);
      } else if (!isFrozen && target.ice) {
        effects.add(target.ice.breaks());
        model.remove(target.ice.model);
        target.ice = null;
      }
      target.ice?.update(seconds, left);
    }
    const since = now - WALK;
    if (since < 0 || since > claws.standsSeconds) walked += seconds * speed;
    const { raised, down } = rakeAt(since, claws);
    dino.rake(raised, down);
    dino.walk(walked);
    effects.update(seconds);
    last = time;
  };
  return { model, animate };
}
