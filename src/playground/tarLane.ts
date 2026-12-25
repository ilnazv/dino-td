import { Group } from 'three';
import { raptor } from '../data/enemies';
import { DinoModel } from '../render/dino';
import { Dripper } from '../render/drip';
import { Effects } from '../render/effects';
import { createTower } from '../render/tower';
import type { SlowAttack, TowerDef } from '../sim/types';
import type { Figure } from './modelView';

/** The dino runs past the tower along x, this far from it. */
const LANE = 1.1;
/** Where it starts and ends, just inside the edges of the ground. */
const END = 2.4;

/** A tar sprayer with a raptor running past again and again, in and out of range. */
export function createTarLane(def: TowerDef, { slowPercent }: SlowAttack): Figure {
  const model = new Group();
  const tower = createTower(def.id, def);
  const effects = new Effects();
  const dino = new DinoModel(raptor.id);
  let dripper = new Dripper();
  model.add(tower.model, effects.model);

  let last = 0;
  let distance = 0;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    const inRange = Math.hypot(distance - END, LANE) <= def.range;
    distance += raptor.speed * (inRange ? 1 - slowPercent / 100 : 1) * seconds;
    if (distance > 2 * END) {
      distance = 0;
      dripper = new Dripper();
    }
    dino.model.position.set(distance - END, 0, LANE);
    dino.walk(distance);
    dino.paint(inRange ? 'tar' : null);
    model.add(dino.model);
    dripper.update(dino.model, distance, inRange, effects);
    tower.update(null, seconds, inRange);
    effects.update(seconds);
  };
  return { model, animate };
}
