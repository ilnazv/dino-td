import { Group } from 'three';
import { DinoModel } from '../render/dino';
import { DROP_HEIGHT, hang } from '../render/herd';
import type { EnemyDef, Load } from '../sim/types';
import type { Figure } from './modelView';

/** Seconds that it carries the other one, and that this one runs along below it afterwards. */
const [CARRIES, RUNS] = [2.2, 1.6];

/** A dino that flies on the spot with another one in its feet, and drops it again and again. */
export function createDropLoop(
  { id, speed }: EnemyDef,
  look: string,
  { enemy, fallSeconds }: Load,
): Figure {
  const model = new Group();
  const [dino, held, dropped] = [
    new DinoModel(id, look),
    new DinoModel(enemy.id),
    new DinoModel(enemy.id),
  ];
  model.add(dino.model, dropped.model);
  const animate = (time: number) => {
    const now = time % (CARRIES + fallSeconds + RUNS);
    const since = now - CARRIES;
    dino.walk(time * speed);
    dino.hold(since < 0 ? held : null);
    hang(held, time * speed);
    dropped.model.visible = since >= 0;
    dropped.model.position.y =
      DROP_HEIGHT * (1 - Math.min(1, Math.max(0, since) / fallSeconds) ** 2);
    dropped.walk(Math.max(0, since - fallSeconds) * enemy.speed);
  };
  animate(0);
  return { model, animate };
}
