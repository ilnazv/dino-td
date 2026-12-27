import { CircleGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { Wader, type Wading } from '../render/wade';
import type { EnemyDef, Vec2 } from '../sim/types';
import type { Figure } from './modelView';

/** Tiles from the middle to where it starts and ends, and to the banks. More for a dino that is bigger than it was made. */
const [REACH, BANK] = [2, 0.9];

/** A dino that walks into a pool and swims through it, on the water or under it, again and again. */
export function createSwimLoop({ id, speed }: EnemyDef, look: string, does: Wading): Figure {
  const model = new Group();
  const effects = new Effects();
  const dino = new DinoModel(id, look);
  const { halfWidth, scale } = dino.look;
  const size = Math.max(1, scale);
  const [reach, bank] = [REACH * size, BANK * size];
  const fromWater = ({ x }: Vec2) => Math.abs(x) - bank;
  const water = new MeshStandardMaterial({ color: 0x4fb3c4, roughness: 0.4 });
  const pool = new Mesh(new CircleGeometry(bank, 40).rotateX(-Math.PI / 2), water);
  pool.position.y = 0.005;
  pool.receiveShadow = true;
  model.add(pool, dino.model, effects.model);
  let [last, round] = [0, -1];
  let wader = new Wader(does, scale);
  const animate = (time: number) => {
    const walked = time * speed;
    if (Math.floor(walked / (2 * reach)) !== round) {
      round = Math.floor(walked / (2 * reach));
      wader = new Wader(does, scale);
    }
    dino.model.position.set((walked % (2 * reach)) - reach, 0, 0);
    dino.model.rotation.set(0, 0, 0);
    dino.walk(walked);
    dino.swim(wader.update(dino.model, fromWater, walked, halfWidth * scale, effects));
    effects.update(time - last);
    last = time;
  };
  return { model, animate };
}
