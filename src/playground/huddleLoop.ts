import { Group, MathUtils } from 'three';
import { catapult } from '../data/towers';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { Shots } from '../render/tower';
import type { EnemyDef, Huddle } from '../sim/types';
import type { Figure } from './modelView';

/** Where each walks in the ball, and how far it runs from there when a stone hits it. */
const SPOTS = [
  { x: 0.02, z: 0, runs: [0.25, 0.1] },
  { x: 0.3, z: 0.08, runs: [0.6, 0.25] },
  { x: -0.28, z: 0.06, runs: [-0.7, 0.3] },
  { x: 0.12, z: 0.26, runs: [0.05, 0.75] },
  { x: 0.1, z: -0.24, runs: [0.1, -0.7] },
] as const;
/** Seconds that they walk in a ball before the stone lands. */
const TOGETHER = 2.5;

/** Some that walk on the spot in a ball, until a stone drives them apart, again and again. */
export function createHuddleLoop({ id, speed }: EnemyDef, look: string, huddles: Huddle): Figure {
  const model = new Group();
  const [effects, flying] = [new Effects(), new Shots()];
  const dinos = SPOTS.map((spot) => ({ spot, dino: new DinoModel(id, look) }));
  model.add(...dinos.map(({ dino }) => dino.model), effects.model, flying.model);
  const { flightTime, splashRadius } = catapult.attack;
  const length = TOGETHER + huddles.scatteredSeconds;
  let last = 0;
  const animate = (time: number) => {
    const [before, now] = [last % length, time % length];
    const away = MathUtils.smoothstep(now, TOGETHER, TOGETHER + 0.4);
    const apart = away * (1 - MathUtils.smoothstep(now, length - 0.6, length));
    dinos.forEach(({ spot, dino }, i) => {
      const [x, z] = spot.runs;
      dino.model.position.set(spot.x + x * apart, 0, spot.z + z * apart);
      dino.walk(time * speed + i * 0.13);
      dino.flinch(now < TOGETHER ? Number.POSITIVE_INFINITY : now - TOGETHER);
    });
    const thrown = TOGETHER - flightTime;
    if (before < thrown && now >= thrown) {
      flying.launch(catapult.id, {
        thrower: 0,
        from: { x: 2.4, y: -1.2 },
        to: { x: 0, y: 0 },
        duration: flightTime,
        splashRadius,
        lineLength: 0,
        follow: () => null,
      });
    }
    effects.update(time - last);
    flying.update(time - last);
    last = time;
  };
  return { model, animate };
}
