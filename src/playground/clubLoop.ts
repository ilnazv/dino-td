import { Group } from 'three';
import { spearThrower } from '../data/towers';
import { Blow, Dazed } from '../render/dazed';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { stanceAt, swingTail } from '../render/swing';
import { createTower } from '../render/tower';
import type { Club, EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it walks before it swings, and that the tower works again before the next round. */
const WALK = 1.2;
const WORKS = 0.8;
/** The tower stands beside the road. */
const TOWER = { x: 0, y: -1 };

/** A dino that walks on the spot, stops and hits a tower with its tail, again and again. The tower stops for a while. */
export function createClubLoop(def: EnemyDef, look: string, club: Club): Figure {
  const { hitsAfterSeconds, standsSeconds, stopsSeconds } = club;
  const dino = new DinoModel(def.id, look);
  const tower = createTower(spearThrower.id, spearThrower);
  const effects = new Effects();
  const model = new Group().add(dino.model, tower.model, effects.model);
  tower.model.position.set(TOWER.x, 0, TOWER.y);
  let dazed: Dazed | null = null;
  const round = WALK + hitsAfterSeconds + stopsSeconds + WORKS;
  let [last, walked] = [0, 0];
  const animate = (time: number) => {
    const [seconds, now, before] = [time - last, time % round, last % round];
    last = time;
    const since = now - WALK;
    const swings = since >= 0 && since < standsSeconds;
    if (!swings) walked += seconds * def.speed;
    dino.model.position.set(0, 0, 0);
    dino.model.rotation.set(0, 0, 0);
    const turned = swings ? swingTail(dino.model, 0, TOWER, since, club) : 0;
    dino.swing(swings ? stanceAt(since, club) : 0);
    dino.walk(walked + turned * 0.25);
    const stopped = since - hitsAfterSeconds;
    if (stopped >= 0 && before - WALK < hitsAfterSeconds) {
      effects.add(new Blow(TOWER, 0));
      dazed = new Dazed(TOWER, 0);
      model.add(dazed.model);
    }
    const left = stopsSeconds - stopped;
    if (dazed && stopped >= 0 && left > 0) dazed.update(seconds, tower.model, left);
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
