import { Group } from 'three';
import { Burrower } from '../render/burrow';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { LooseEarth } from '../render/looseEarth';
import { createSoftGround } from '../render/softGround';
import { tunnelsOf } from '../sim/dig';
import type { Digging, EnemyDef, MapDef } from '../sim/types';
import type { Figure } from './modelView';

/** Tiles of road, and where it is soft. */
const [LENGTH, FROM, TO] = [4.4, 1, 3.4];
/** Where a stone brings the tunnel down, every other time. */
const FALLS = 2.3;
const CHANGE = 0.12;

/** A dino that digs in and comes up at the other end, and the next time is dug out halfway. */
export function createDigLoop(
  { id, speed }: EnemyDef,
  look: string,
  { stunnedSeconds }: Digging,
): Figure {
  const map: MapDef = {
    id: 'soft',
    width: LENGTH,
    height: 1,
    path: [
      { x: 0, y: 0 },
      { x: LENGTH, y: 0 },
    ],
    softGround: [{ from: { x: FROM, y: 0 }, to: { x: TO, y: 0 } }],
  };
  const [effects, earth, dino] = [new Effects(), new LooseEarth(), new DinoModel(id, look)];
  const model = new Group();
  model.add(createSoftGround(map), dino.model, effects.model, earth.model);
  // The Playground looks at the middle.
  model.position.x = -LENGTH / 2;
  const burrower = new Burrower(tunnelsOf(map), dino.look.scale);
  const [calm, falls] = [LENGTH / speed, LENGTH / speed + stunnedSeconds];
  let last = 0;
  const animate = (time: number) => {
    const now = time % (calm + falls);
    const isDugOut = now >= calm;
    const since = isDugOut ? now - calm - FALLS / speed : 0;
    const stunned = isDugOut && since > 0 && since < stunnedSeconds;
    const stood = Math.min(stunnedSeconds, Math.max(0, since));
    const distance = (isDugOut ? now - calm - stood : now) * speed;
    dino.model.position.set(distance, 0, 0);
    dino.model.rotation.set(0, 0, 0);
    const isBelow = distance > FROM && distance < TO && since <= 0;
    const seconds = Math.max(0, time - last);
    dino.swim(burrower.update(dino.model, distance, isBelow, seconds, earth, effects));
    if (since > 0)
      dino.honk(stunned ? Math.min(1, since / CHANGE, (stunnedSeconds - since) / CHANGE) : 0);
    dino.walk(distance);
    earth.update(seconds);
    effects.update(seconds);
    last = time;
  };
  return { model, animate };
}
