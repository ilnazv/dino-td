import { Group } from 'three';
import { spearThrower } from '../data/towers';
import { StolenCoins, spilledCoins } from '../render/coins';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { createTower } from '../render/tower';
import type { EnemyDef, Stealing } from '../sim/types';
import type { Figure } from './modelView';

/** Its way past the tower along x, and how far from it. */
const [END, LANE] = [2.2, 1];
/** So often it comes past, with a fuller bag each time. The last time it loses everything. */
const LAPS = 4;

/** A dino that comes past a tower and steals from it, again and again. */
export function createStealLoop(
  { id, speed }: EnemyDef,
  look: string,
  { money, reach }: Stealing,
): Figure {
  const model = new Group();
  const tower = createTower(spearThrower.id, spearThrower);
  const dino = new DinoModel(id, look);
  const effects = new Effects();
  tower.model.position.z = -LANE / 2;
  model.add(tower.model, dino.model, effects.model);
  const steals = END - Math.sqrt(reach ** 2 - LANE ** 2);
  let [last, before] = [0, 0];
  const animate = (time: number) => {
    const walked = (time * speed) % (2 * END * LAPS);
    const [lap, at] = [Math.floor(walked / (2 * END)), walked % (2 * END)];
    dino.model.position.set(at - END, 0, LANE / 2);
    dino.walk(time * speed);
    const passed = (spot: number) => {
      const where = lap * 2 * END + spot;
      return before < where && walked >= where;
    };
    if (passed(steals)) {
      dino.fillBag((lap + 1) / LAPS);
      effects.add(new StolenCoins({ x: 0, y: -LANE / 2 }, () => dino.bagAt()));
    }
    if (lap === LAPS - 1 && passed(1.5 * END)) {
      effects.add(spilledCoins(dino.bagAt(), LAPS * 2 * money));
      dino.fillBag(0);
    }
    before = walked;
    tower.update(null, time - last);
    effects.update(time - last);
    last = time;
  };
  return { model, animate };
}
