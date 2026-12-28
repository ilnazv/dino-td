import { DodecahedronGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { scavengingOn } from '../sim/bones';
import { dinoStats } from '../sim/stats';
import { toSteps } from '../sim/time';
import type { MapDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { dinoLook } from './dinos';
import { Sculpt, Tube, v } from './dinos/sculpt';
import { Burst, type Effects } from './effects';
import { laneOf, roadSpot, swimSpot } from './lanes';
import { smooth } from './noise';
import type { DinoChoice } from './themes/look';

type BonesView = WorldView['bones'][number];

const [PALE, SHADE, DARK] = [0xf4ecd6, 0xcdbf9f, 0x3a3034];
/** How deep they lie in the ground before they come out, in tiles. */
const DEPTH = 0.42;
/** What is left of them when the last bite is taken. */
const LAST_BITE = 0.35;
/** Seconds in which bones that nobody ate sink away. */
const SINKS = 0.8;
/** How much nearer to the middle of the road they lie than the dino walked. */
const INWARDS = 0.6;

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
const chips = { material, count: 8, size: 0.09, speed: 1.4, seconds: 0.45 };

/** Ribs that stand up from the ground along a spine, with a skull in front. About a tile long. */
function skeleton() {
  const shape = new Sculpt();
  const spine = new Tube([
    [-0.42, 0.06, 0.02, 0.02],
    [-0.2, 0.13, 0.04, 0.04],
    [0.1, 0.15, 0.045, 0.045],
    [0.26, 0.1, 0.03, 0.03],
  ]);
  spine.skin(shape, PALE, { sides: 5, steps: 6 });
  [-0.22, -0.09, 0.04, 0.17].forEach((x, i) => {
    const high = [0.26, 0.34, 0.36, 0.28][i] ?? 0.3;
    for (const side of [1, -1]) {
      const [foot, bend, tip] = [
        v(x, 0.13, 0),
        v(x - 0.02, high * 0.75, side * 0.19),
        v(x - 0.05, high, side * 0.09),
      ];
      shape.leaf(foot, bend, v(1, 0, 0), 0.06, SHADE, PALE, 0.8);
      shape.leaf(bend, tip, v(1, 0, 0), 0.05, PALE, PALE, 0.8, 0.2);
    }
  });
  const skull = new DodecahedronGeometry(0.12).scale(1.25, 0.85, 0.9).translate(0.42, 0.12, 0);
  shape.add(skull, PALE);
  shape.add(new DodecahedronGeometry(0.075).scale(1.5, 0.6, 0.9).translate(0.55, 0.08, 0), SHADE);
  for (const side of [1, -1])
    shape.add(new DodecahedronGeometry(0.036).translate(0.46, 0.16, side * 0.09), DARK);
  return shape.build();
}

/** Made when the first dino leaves its bones. */
let shape: ReturnType<typeof skeleton> | undefined;

/** What is left of one dino. It comes out of the ground where the dino sank in, and gets less as it is eaten. */
export class Skeleton {
  readonly model = new Group();
  private readonly mesh: Mesh;

  /** `scale` is that of the dino. */
  constructor(scale: number) {
    shape ??= skeleton();
    this.mesh = new Mesh(shape, material);
    this.mesh.castShadow = true;
    this.mesh.scale.setScalar(0.45 + 0.4 * scale);
    this.model.add(this.mesh);
  }

  /** How much of it is seen, from 0 to 1. */
  show(share: number): void {
    this.mesh.position.y = -DEPTH * (1 - share);
    this.mesh.visible = share > 0;
  }
}

/** How far to the side of the middle of the road the bones of a dino lie. */
export function bonesAside({ id, def }: Pick<BonesView, 'id' | 'def'>, looks: DinoChoice): number {
  const { halfWidth, scale } = dinoLook(def.id, looks[def.id]);
  return INWARDS * laneOf(id, halfWidth * scale);
}

/** How much of some bones is seen while a dino eats them, at a share of its meal. */
export const eatenAt = (share: number) => 1 - (1 - LAST_BITE) * share;

/** Draws the bones on the road, from when they come out of the ground until they are eaten or sink away. */
export class BonesOnRoad {
  readonly model = new Group();
  private readonly shown = new Map<number, { readonly bones: Skeleton; share: number }>();

  constructor(
    private readonly map: Pick<MapDef, 'path' | 'river'>,
    private readonly effects: Effects,
    private readonly looks: DinoChoice,
  ) {}

  update(world: WorldView): void {
    if (world.bones.length === 0 && this.shown.size === 0) return;
    const scavenges = scavengingOn(world);
    const present = new Set<number>();
    for (const each of world.bones) {
      present.add(each.id);
      const shown = this.shown.get(each.id) ?? this.add(world, each);
      const eater = world.enemies.find(({ id }) => id === each.eater);
      const bare = smooth(0.45, 0, each.bareIn / toSteps(scavenges?.bareAfterSeconds ?? 1));
      const eaten = eater ? 1 - eater.eating / toSteps(scavenges?.eatsSeconds ?? 1) : 0;
      shown.share = Math.min(bare, eatenAt(eaten), smooth(0, toSteps(SINKS), each.stepsLeft));
      shown.bones.show(shown.share);
    }
    for (const [id, { bones, share }] of this.shown) {
      if (present.has(id)) continue;
      this.shown.delete(id);
      this.model.remove(bones.model);
      if (share < LAST_BITE / 2) continue;
      this.effects.add(new Burst(bones.model.position.clone().add(new Vector3(0, 0.15, 0)), chips));
    }
  }

  clear(): void {
    this.shown.clear();
    this.model.clear();
  }

  private add(world: WorldView, each: BonesView) {
    const bones = new Skeleton(dinoLook(each.def.id, this.looks[each.def.id]).scale);
    const { map, looks } = this;
    const aside = bonesAside(each, looks);
    const { x, y, heading } = dinoStats(world, each).swims
      ? swimSpot(map, each.distance, aside)
      : roadSpot(map.path, each.distance, aside);
    bones.model.position.set(x, 0, y);
    // No two lie the same way.
    bones.model.rotation.y = -heading + 2.4 * each.id;
    this.model.add(bones.model);
    const shown = { bones, share: 0 };
    this.shown.set(each.id, shown);
    return shown;
  }
}

/** Seconds from one bite to the next. */
const BITE = 0.27;

/** How far down its head is while it eats, from 0 to 1, after some seconds and with some left. */
export function peckAt(since: number, left: number): number {
  const bent = Math.min(1, since / 0.15, left / 0.15);
  return Math.max(0, bent) * (0.84 + 0.16 * Math.cos((2 * Math.PI * since) / BITE));
}
