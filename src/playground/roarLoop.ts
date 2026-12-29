import { Group } from 'three';
import { catapult, spearThrower } from '../data/towers';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { Frightened } from '../render/fright';
import { RoarShadow, RoarWaves, roarAt, turnTowards } from '../render/roar';
import { createTower } from '../render/tower';
import type { EnemyDef, Terror } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it stops, and that the tower works again before the next round. */
const WALK = 1.4;
const WORKS = 0.8;
/** One with people, and one that fears nothing. */
const PEOPLE = { x: 0.9, y: 2 };
const MACHINE = { x: -1.1, y: 1.9 };
const TO = Math.PI / 2;

/** A dino that walks on the spot, turns and roars at two towers, again and again. Only the one with people on it stops. */
export function createRoarLoop(def: EnemyDef, look: string, terror: Terror): Figure {
  const { standsSeconds, warnsSeconds, stopsSeconds } = terror;
  const dino = new DinoModel(def.id, look);
  const people = createTower(spearThrower.id, spearThrower);
  const machine = createTower(catapult.id, catapult);
  people.model.position.set(PEOPLE.x, 0, PEOPLE.y);
  machine.model.position.set(MACHINE.x, 0, MACHINE.y);
  const effects = new Effects();
  const model = new Group().add(dino.model, people.model, machine.model, effects.model);
  const way = { from: { x: 0, y: 0 }, heading: TO };
  const round = WALK + warnsSeconds + stopsSeconds + WORKS;
  let frightened: Frightened | null = null;
  let [last, walked, since] = [0, 0, -WALK];
  const animate = (time: number) => {
    const [seconds, before] = [time - last, since];
    last = time;
    since = (time % round) - WALK;
    if (since < 0 || since >= standsSeconds) walked += seconds * def.speed;
    if (since >= 0 && before < 0) {
      const left = () => (since >= 0 && since < warnsSeconds ? 1 - since / warnsSeconds : null);
      effects.add(new RoarShadow(way, terror, left));
    }
    if (since >= warnsSeconds && before < warnsSeconds && before >= 0) {
      effects.add(new RoarWaves(way, terror));
      frightened = new Frightened(PEOPLE, 0);
      model.add(frightened.model);
    }
    const { turned, breath, roar } = roarAt(since, terror);
    const turn = turnTowards(0, TO, turned);
    dino.model.rotation.y = -turn;
    dino.roar(breath, roar);
    dino.walk(walked + 0.25 * turn);
    const left = warnsSeconds + stopsSeconds - since;
    if (frightened && since >= warnsSeconds && left > 0) frightened.update(seconds, people, left);
    else if (frightened) {
      model.remove(frightened.model);
      frightened = null;
      people.model.rotation.z = 0;
      people.duck?.(0);
    }
    people.update(null, frightened ? 0 : seconds);
    machine.update(null, seconds);
    effects.update(seconds);
  };
  return { model, animate };
}
