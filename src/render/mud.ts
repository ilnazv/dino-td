import {
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Vector3,
} from 'three';
import type { Effect } from './effects';
import { rand } from './noise';
import { grit, type PuffKind, Puffs } from './puffs';

const MUD = 0x6b4a26;
const WET_MUD = 0x8a6334;
/** Seconds from the mouth to the tower. */
export const MUD_FLIES = 0.3;
/** Where it lands on a tower, in tiles above the ground. */
const LANDS = 0.75;
const ARC = 0.45;
const BLOBS = 16;
/** Seconds in which it covers a tower, and in which it falls off at the end. */
const COVERS = 0.12;
const FALLS_OFF = 0.6;

const drops: PuffKind = { shape: grit, colors: [MUD, WET_MUD], size: 0.07, life: 0.5, gravity: 5 };
const ball = new IcosahedronGeometry(0.13, 1);
const blob = new DodecahedronGeometry(1);
const ring = new RingGeometry(0.965, 1, 56).rotateX(-Math.PI / 2);
const paints = [MUD, WET_MUD].map(
  (color) => new MeshStandardMaterial({ color, flatShading: true, roughness: 0.55 }),
);
const [paint] = paints;
const ringPaint = new MeshBasicMaterial({
  color: MUD,
  transparent: true,
  opacity: 0.8,
  depthWrite: false,
});

/** A lump of mud that flies from a dino's mouth to a tower, and bursts there. */
export class Spittle implements Effect {
  readonly model = new Group();
  private readonly lump = new Mesh(ball, paint);
  private readonly drops = new Puffs(drops, BLOBS * 2);
  private readonly from: Vector3;
  private readonly to: Vector3;
  private age = 0;
  private landed = false;

  constructor(from: Vector3, tower: { readonly x: number; readonly y: number }, height = 0) {
    this.from = from.clone();
    this.to = new Vector3(tower.x, height + LANDS, tower.y);
    this.model.add(this.lump, this.drops.model);
    this.drops.burst(this.from, 5, 0.8, 0.4);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { lump, from, to } = this;
    const share = Math.min(1, this.age / MUD_FLIES);
    lump.position.lerpVectors(from, to, share);
    lump.position.y += ARC * 4 * share * (1 - share);
    // Long while it is fast.
    lump.scale.set(1.5, 0.85, 0.85);
    lump.rotation.y = Math.atan2(from.z - to.z, to.x - from.x);
    if (share === 1 && !this.landed) {
      this.landed = true;
      lump.visible = false;
      this.drops.burst(to, BLOBS, 1.6, 1.2);
      this.drops.finish();
    }
    return this.drops.update(seconds) || !this.landed;
  }
}

/** Mud that sticks to a tower, and a ring on the ground as far as it still sees. */
export class MudCover {
  readonly model = new Group();
  private readonly lumps = new Group();
  private readonly ring = new Mesh(ring, ringPaint);
  /** Below 0 while it still flies there. */
  private age = -MUD_FLIES;

  /** `height` is that of the ground under the tower. */
  constructor(tower: { readonly x: number; readonly y: number }, height = 0) {
    for (let i = 0; i < BLOBS; i++) {
      const mesh = new Mesh(blob, paints[i % 2]);
      const [turn, high] = [i * 2.4, rand(i, 3, 61)];
      const out = 0.24 + 0.14 * rand(i, 1, 61);
      mesh.position.set(Math.cos(turn) * out, 0.12 + 0.75 * high, Math.sin(turn) * out);
      const size = 0.07 + 0.08 * rand(i, 2, 61);
      mesh.scale.set(size, size * (0.8 + 0.7 * rand(i, 4, 61)), size);
      mesh.castShadow = true;
      this.lumps.add(mesh);
    }
    this.lumps.position.y = height;
    this.ring.position.y = 0.022;
    this.model.add(this.lumps, this.ring);
    this.model.position.set(tower.x, 0, tower.y);
    this.model.visible = false;
  }

  /** `range` is how far the tower sees now, in tiles, and `left` how many seconds the mud stays. */
  update(seconds: number, range: number, left: number): void {
    this.age += seconds;
    const on = Math.min(1, this.age / COVERS);
    const drying = Math.min(1, left / FALLS_OFF);
    this.model.visible = on > 0;
    if (on <= 0) return;
    this.lumps.scale.set(on, drying, on);
    this.ring.scale.set(range * on, 1, range * on);
  }
}
