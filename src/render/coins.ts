import {
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { Effect } from './effects';
import { rand } from './noise';
import { type PuffKind, Puffs } from './puffs';

const GOLD = 0xffd23f;
const coin = new CylinderGeometry(0.075, 0.075, 0.024, 10);
const gold = new MeshStandardMaterial({
  color: GOLD,
  emissive: 0xb87a00,
  emissiveIntensity: 0.45,
  flatShading: true,
});
const falling: PuffKind = {
  shape: new CylinderGeometry(1, 1, 0.32, 10),
  colors: [GOLD, 0xffe98a, 0xe8a82a],
  size: 0.1,
  life: 1.1,
  gravity: 7,
  bright: true,
};

/** So many fly from a tower. */
const COINS = 5;
/** Seconds that each one flies, and from one to the next. */
const [FLIES, APART] = [0.42, 0.06];
const HIGH = 0.55;
/** Where they leave a tower. */
const FROM = 0.6;
const matrix = new Matrix4();
const turn = new Quaternion();
const axis = new Vector3(0.7, 0.2, 0.7).normalize();
const size = new Vector3();

/** Coins that fly one after the other from a tower into the bag of a dino. */
export class StolenCoins implements Effect {
  readonly model = new Group();
  private readonly coins = new InstancedMesh(coin, gold, COINS);
  private readonly from: Vector3;
  private readonly bag: () => Vector3 | null;
  /** Where the bag was last, in case its dino is gone before they arrive. */
  private readonly to: Vector3;
  private age = 0;

  /** `bag` tells where the bag is right now, or null once it is gone. */
  constructor(tower: { readonly x: number; readonly y: number }, bag: () => Vector3 | null) {
    this.from = new Vector3(tower.x, FROM, tower.y);
    this.bag = bag;
    this.to = bag() ?? this.from.clone();
    this.coins.frustumCulled = false;
    this.model.add(this.coins);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const bag = this.bag();
    if (bag) this.to.copy(bag);
    for (let i = 0; i < COINS; i++) {
      const share = Math.min(1, Math.max(0, (this.age - i * APART) / FLIES));
      const at = this.from.clone().lerp(this.to, share);
      at.x += 0.25 * (rand(i, 1, 71) - 0.5) * (1 - share);
      at.y += HIGH * 4 * share * (1 - share);
      turn.setFromAxisAngle(axis, i + 14 * this.age);
      size.setScalar(share > 0 && share < 1 ? 1 : 0);
      this.coins.setMatrixAt(i, matrix.compose(at, turn, size));
    }
    this.coins.instanceMatrix.needsUpdate = true;
    if (this.age < FLIES + COINS * APART) return true;
    this.coins.dispose();
    return false;
  }
}

/** All that a dino had in its bag, bouncing over the road. More coins for more money, up to a limit. */
export function spilledCoins(at: Vector3, money: number): Effect {
  const count = Math.min(24, 4 + money);
  const coins = new Puffs(falling, count);
  coins.burst(at, count, 1.1, 3.2);
  coins.finish();
  return coins;
}
