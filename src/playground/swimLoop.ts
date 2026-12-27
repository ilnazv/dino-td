import { CircleGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { DinoModel } from '../render/dino';
import { Effects } from '../render/effects';
import { Wader, type Wading } from '../render/wade';
import type { EnemyDef } from '../sim/types';
import type { Figure } from './modelView';

/** Tiles from the middle to where it starts and ends, and to the banks. */
const [REACH, BANK] = [2, 0.9];
const river = {
  line: [
    { x: 0, y: -9 },
    { x: 0, y: 9 },
  ],
  width: 2 * BANK,
};

/** A dino that walks into a pool and swims through it, on the water or under it, again and again. */
export function createSwimLoop({ id, speed }: EnemyDef, look: string, does: Wading): Figure {
  const model = new Group();
  const effects = new Effects();
  const dino = new DinoModel(id, look);
  const { halfWidth, scale } = dino.look;
  const water = new MeshStandardMaterial({ color: 0x4fb3c4, roughness: 0.4 });
  const pool = new Mesh(new CircleGeometry(BANK, 40).rotateX(-Math.PI / 2), water);
  pool.position.y = 0.005;
  pool.receiveShadow = true;
  model.add(pool, dino.model, effects.model);
  let [last, round] = [0, -1];
  let wader = new Wader(does);
  const animate = (time: number) => {
    const walked = time * speed;
    if (Math.floor(walked / (2 * REACH)) !== round) {
      round = Math.floor(walked / (2 * REACH));
      wader = new Wader(does);
    }
    dino.model.position.set((walked % (2 * REACH)) - REACH, 0, 0);
    dino.model.rotation.set(0, 0, 0);
    dino.walk(walked);
    dino.swim(wader.update(dino.model, { river }, walked, halfWidth * scale, effects));
    effects.update(time - last);
    last = time;
  };
  return { model, animate };
}
