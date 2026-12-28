import { Group } from 'three';
import { spearThrower } from '../data/towers';
import { Blast } from '../render/blast';
import { Dazed } from '../render/dazed';
import { DefeatShow } from '../render/defeat';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { createTower } from '../render/tower';
import type { Bursting, EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it bursts, and that the tower works again before the next round. */
const WALK = 1.6;
const WORKS = 0.8;
/** The tower stands beside the road. */
const TOWER = { x: 0, y: -1 };

/** A dino that walks on the spot and bursts, again and again. The tower beside it stops for a while. */
export function createBurstLoop(def: EnemyDef, look: string, bursts: Bursting): Figure {
  const tower = createTower(spearThrower.id, spearThrower);
  tower.model.position.set(TOWER.x, 0, TOWER.y);
  const effects = new Effects();
  const model = new Group().add(tower.model, effects.model);
  const round = WALK + bursts.stopsSeconds + WORKS;
  let dino: DinoModel | null = null;
  let dazed: Dazed | null = null;
  let last = 0;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    const now = time % round;
    if (now < WALK) {
      if (!dino) {
        dino = new DinoModel(def.id, look);
        model.add(dino.model);
      }
      dino.walk(time * def.speed);
    } else if (dino) {
      effects.add(new DefeatShow(dino, dino.look.defeats[0], 1));
      effects.add(new Blast({ x: 0, y: 0 }, bursts.radius));
      dazed = new Dazed(TOWER, 0);
      model.add(dazed.model);
      dino = null;
    }
    const left = WALK + bursts.stopsSeconds - now;
    if (dazed && now >= WALK && left > 0) dazed.update(seconds, tower.model, left);
    else if (dazed) {
      model.remove(dazed.model);
      dazed = null;
      tower.model.rotation.z = 0;
    }
    tower.update(null, dazed ? 0 : seconds);
    effects.update(seconds);
  };
  return { model, animate };
}
