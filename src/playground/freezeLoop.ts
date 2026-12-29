import { Group, MathUtils, Vector3 } from 'three';
import { spearThrower } from '../data/towers';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { IceBlock, IceBreath } from '../render/ice';
import { createTower } from '../render/tower';
import type { EnemyDef, Freeze } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it breathes in, in which its pose changes, and that the tower is shown free. */
const [WALK, CHANGE, FREE] = [1.2, 0.18, 1];
const TOWER = { x: 1.7, y: 0 };

/** A dino that walks on the spot, breathes in, and freezes a tower in front of it, again and again. */
export function createFreezeLoop({ id, speed }: EnemyDef, look: string, freezes: Freeze): Figure {
  const model = new Group();
  const effects = new Effects();
  const dino = new DinoModel(id, look);
  const tower = createTower(spearThrower.id, spearThrower);
  tower.model.position.set(TOWER.x, 0, TOWER.y);
  model.add(dino.model, tower.model, effects.model);
  const blows = WALK + freezes.aimsSeconds;
  const melts = blows + freezes.seconds;
  let [last, walked]: [number, number] = [0, 0];
  let ice: IceBlock | null = null;
  const animate = (time: number) => {
    const seconds = time - last;
    const now = time % (melts + FREE);
    if (!ice && now >= blows && now < melts) {
      ice = new IceBlock(TOWER);
      model.add(ice.model);
      effects.add(new IceBreath(new Vector3(0.5, 1.05, 0), TOWER));
    }
    if (ice && (now >= melts || now < blows)) {
      effects.add(ice.breaks());
      model.remove(ice.model);
      ice = null;
    }
    ice?.update(seconds, melts - now);
    tower.update(Math.PI, ice ? 0 : seconds, false);
    if (now < WALK || now >= blows) walked += seconds * speed;
    dino.honk(MathUtils.clamp(Math.min(now - WALK, blows - now) / CHANGE, 0, 1));
    dino.walk(walked);
    effects.update(seconds);
    last = time;
  };
  return { model, animate };
}
