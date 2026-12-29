import { Group } from 'three';
import { compy } from '../data/enemies';
import { DinoModel } from '../render/dino';
import { Fumes } from '../render/fumes';
import { WarmGround } from '../render/warmth';
import type { EnemyDef, Warming } from '../sim/types';
import type { Figure } from './modelView';

/** Where those walk that it heals. */
const OTHERS = [
  [-1.15, -0.25],
  [1.2, 0.3],
  [-0.9, 0.55],
] as const;

/** A dino that walks on the spot and heals others beside it. */
export function createWarmLoop({ id, speed }: EnemyDef, look: string, { radius }: Warming): Figure {
  const dino = new DinoModel(id, look);
  const ground = new WarmGround(radius);
  const fumes = new Fumes();
  const others = OTHERS.map(([x, z], i) => {
    const other = new DinoModel(compy.id);
    other.model.position.set(x, 0, z);
    return { other, due: i / OTHERS.length };
  });
  const model = new Group().add(dino.model, ground.model, fumes.model);
  model.add(...others.map(({ other }) => other.model));
  let last = 0;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    dino.walk(time * speed);
    ground.update(dino.model.position, seconds);
    others.forEach((each, i) => {
      each.other.walk(time * speed + i * 0.3);
      each.due = fumes.rise('health', each.other.model.position, each.due, seconds);
    });
    fumes.update(seconds);
  };
  return { model, animate };
}
