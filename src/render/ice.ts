import {
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { CLICKS_TO_BREAK } from '../data/ice';
import type { Vec2 } from '../sim/types';
import type { Effect } from './effects';
import { rand } from './noise';
import { grit, type PuffKind, Puffs } from './puffs';

/** Seconds that the breath takes to a tower, and that it goes on. */
export const ICE_FLIES = 0.3;
const BLOWS = 0.45;
const FLAKES = 46;
/** Where it meets a tower, in tiles above the ground. */
const MEETS = 0.6;
/** Seconds in which ice grows over a tower, and in which it shakes before it breaks. */
const GROWS = 0.25;
const SHAKES = 0.7;
const SPIKES = 9;
const SHARDS = 22;
/** What one click breaks off, and seconds that the rest shakes. */
const CHIPS = 9;
const JOLT = 0.18;

const flakes: PuffKind = {
  shape: new IcosahedronGeometry(1, 0),
  colors: [0xffffff, 0xd4f3ff, 0x9fe2f8],
  size: 0.1,
  life: 0.55,
};
const shards: PuffKind = {
  shape: grit,
  colors: [0xe4faff, 0x8fdcf8, 0xffffff],
  size: 0.08,
  life: 0.7,
  gravity: 7,
};
const spike = new ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
const clear = new MeshStandardMaterial({
  color: 0x8fdcf8,
  emissive: 0x2a7fa8,
  emissiveIntensity: 0.35,
  flatShading: true,
  roughness: 0.25,
  transparent: true,
  opacity: 0.62,
  depthWrite: false,
});
const frost = new MeshStandardMaterial({ color: 0xf2fcff, flatShading: true });

/** Icy breath that streams from a dino's mouth to a tower. */
export class IceBreath implements Effect {
  readonly model: Puffs['model'];
  private readonly puffs = new Puffs(flakes, FLAKES);
  private readonly from: Vector3;
  private readonly speed: Vector3;
  private age = 0;
  private blown = 0;

  constructor(from: Vector3, tower: Vec2) {
    this.model = this.puffs.model;
    this.from = from.clone();
    this.speed = new Vector3(tower.x, MEETS, tower.y).sub(from).divideScalar(ICE_FLIES);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const due = Math.min(FLAKES, Math.ceil((this.age / BLOWS) * FLAKES));
    for (; this.blown < due; this.blown++) {
      const [x, y, z] = [1, 2, 3].map((k) => 1.1 * (rand(this.blown, k, 71) - 0.5));
      // Slower than the first, so that it does not fly past the tower.
      const speed = this.speed.clone().multiplyScalar(0.55 + 0.35 * rand(this.blown, 4, 71));
      this.puffs.emit(this.from, speed.add(new Vector3(x, y, z)));
    }
    if (this.blown === FLAKES) this.puffs.finish();
    return this.puffs.update(seconds);
  }
}

/** Ice around a tower, which grows, shakes shortly before it melts, and then breaks. */
export class IceBlock {
  readonly model = new Group();
  private readonly ice = new Group();
  /** Below 0 while the breath is still on its way. */
  private age = -ICE_FLIES;
  private clicks = 0;
  private jolt = 0;

  constructor({ x, y }: Vec2) {
    for (let i = 0; i < SPIKES; i++) {
      const [turn, out] = [i * 2.4, i === 0 ? 0 : 0.2 + 0.16 * rand(i, 1, 73)];
      const mesh = new Mesh(spike, clear);
      const high = i === 0 ? 1.45 : 0.7 + 0.55 * rand(i, 2, 73);
      const wide = i === 0 ? 0.36 : 0.16 + 0.08 * rand(i, 3, 73);
      mesh.position.set(Math.cos(turn) * out, 0, Math.sin(turn) * out);
      mesh.scale.set(wide, high, wide);
      mesh.rotation.set(0.22 * Math.sin(turn) * out * 2, i, -0.22 * Math.cos(turn) * out * 2);
      this.ice.add(mesh);
    }
    this.ice.add(rimOf());
    this.model.add(this.ice);
    this.model.position.set(x, 0, y);
    this.model.visible = false;
  }

  /** Loses a third of its spikes with each click of the player. Returns what flies off with a new one. */
  chip(clicks: number): Effect | null {
    const isNew = clicks > this.clicks;
    this.clicks = clicks;
    // The one in the middle is the last.
    const standing = Math.ceil(SPIKES * (1 - clicks / CLICKS_TO_BREAK));
    for (const [i, one] of this.ice.children.entries()) if (i < SPIKES) one.visible = i < standing;
    if (!isNew) return null;
    this.jolt = JOLT;
    return this.fly(CHIPS);
  }

  /** `left` is how many seconds it stays. */
  update(seconds: number, left: number): void {
    this.age += seconds;
    const grown = Math.min(1, this.age / GROWS);
    this.model.visible = grown > 0;
    if (grown <= 0) return;
    this.ice.scale.set(0.6 + 0.4 * grown, grown, 0.6 + 0.4 * grown);
    this.jolt = Math.max(0, this.jolt - seconds);
    const shakes = Math.max(0, 1 - left / SHAKES, (2 * this.jolt) / JOLT);
    this.ice.rotation.z = 0.05 * Math.sin(this.age * 55) * shakes;
  }

  /** What flies about when it breaks. */
  breaks(): Effect {
    return this.fly(SHARDS);
  }

  private fly(count: number): Effect {
    const flying = new Puffs(shards, count);
    flying.burst(this.model.position.clone().setY(0.55), count, 1.5, 2.2);
    flying.finish();
    return flying;
  }
}

/** Lumps of snow around the foot of the ice. */
function rimOf(): InstancedMesh {
  const lumps = 11;
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 0), frost, lumps);
  const matrix = new Matrix4();
  for (let i = 0; i < lumps; i++) {
    const [angle, out] = [(i / lumps) * 2 * Math.PI, 0.4 + 0.07 * rand(i, 1, 79)];
    const size = 0.06 + 0.06 * rand(i, 2, 79);
    const at = new Vector3(Math.cos(angle) * out, 0.02, Math.sin(angle) * out);
    mesh.setMatrixAt(i, matrix.compose(at, new Quaternion(), new Vector3(size, size * 0.7, size)));
  }
  return mesh;
}
