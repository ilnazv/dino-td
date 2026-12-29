import {
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Vector3,
} from 'three';
import type { GameEvent } from '../sim/events';
import { type GeyserStage, geyserState } from '../sim/geysers';
import type { GeyserDef, MapDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import type { Effect, Effects } from './effects';
import { type MoteKind, Motes } from './motes';
import { rand } from './noise';
import { Puffs, Ring, roundPuff } from './puffs';
import { Kit, once } from './towers/kit';

const SIDES = 11;
const CRUST = [0xc98f62, 0xe8c79a, 0xfaf0d8] as const;
const WATER = [0x3fb3b0, 0x1f7f92] as const;
/** So that it lies on the road and not in it. */
const LIFT = 0.02;
const COLUMN_HEIGHT = 2.2;
const COLUMN_SECONDS = 0.7;
const DROPS = 26;

const bubbleMotes: MoteKind = { colors: [0xffffff, 0xbdf1ee, 0x7fd6d4], size: 0.075, life: 0.4 };
const steamMotes: MoteKind = { colors: [0xffffff, 0xf4f8f6, 0xdde8e6], size: 0.1, life: 1 };

/** How many rise in a second when a stage starts and when it ends. */
const rates: Readonly<Record<GeyserStage, { bubbles: [number, number]; steam: [number, number] }>> =
  {
    calm: { bubbles: [0, 0], steam: [0, 0] },
    bubbles: { bubbles: [5, 22], steam: [0, 4] },
    steams: { bubbles: [24, 34], steam: [18, 46] },
  };

/** A pool of hot water in rings of pale crust, flat enough to walk over. */
export function poolKit(): Kit {
  const kit = new Kit();
  const ring = (reach: number, y: number, seed: number) =>
    Array.from({ length: SIDES }, (_, i) => {
      const angle = (i / SIDES) * 2 * Math.PI;
      const r = reach * (0.92 + 0.16 * rand(i, seed, 61));
      return [Math.cos(angle) * r, y, -Math.sin(angle) * r] as const;
    });
  const rings = [
    ring(0.5, 0, 1),
    ring(0.44, 0.025, 2),
    ring(0.34, 0.05, 3),
    ring(0.26, 0.055, 4),
    ring(0.13, 0.03, 5),
  ];
  [...CRUST, WATER[0]].forEach((color, k) => {
    const [low, high] = [rings[k], rings[k + 1]];
    low?.forEach((a, i) => {
      const j = (i + 1) % SIDES;
      const [b, c, d] = [low[j], high?.[j], high?.[i]];
      if (b && c && d) kit.face([a, b, c, d], color);
    });
  });
  const middle = rings.at(-1);
  if (middle) kit.face(middle, WATER[1]);
  return kit;
}
const pool = once(poolKit);

const columnShape = new CylinderGeometry(0.24, 0.13, 1, 9, 1).translate(0, 0.5, 0);

/** Water that shoots up out of the ground and falls back. */
class Column implements Effect {
  readonly model = new Group();
  private readonly materials = [0xffffff, 0xa9e6e6].map(
    (color) => new MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  private age = 0;

  constructor(at: Vector3) {
    this.model.position.copy(at);
    this.model.add(...this.materials.map((material) => new Mesh(columnShape, material)));
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const share = Math.min(1, this.age / COLUMN_SECONDS);
    const height = COLUMN_HEIGHT * Math.sin(Math.PI * MathUtils.lerp(0.12, 1, share ** 0.7));
    this.model.children.forEach((column, i) => {
      const width = (i === 0 ? 0.6 : 1) * (1 + 0.5 * share);
      column.scale.set(width, Math.max(0.01, height * (i === 0 ? 1 : 0.82)), width);
    });
    if (share < 1) return true;
    for (const material of this.materials) material.dispose();
    return false;
  }
}

interface Shown {
  readonly geyser: GeyserDef;
  readonly at: Vector3;
  /** The parts of the next bubble and the next bit of steam that are due. */
  bubbles: number;
  steam: number;
}

/** Draws the geysers of a map: calm, then with bubbles, then with steam, and then they blow. */
export class Geysers {
  readonly model = new Group();
  private readonly bubbles = new Motes(bubbleMotes);
  private readonly steam = new Motes(steamMotes);
  private readonly shown: readonly Shown[];

  constructor(
    { geysers }: MapDef,
    private readonly effects: Effects,
  ) {
    this.shown = (geysers?.places ?? []).map((geyser, i) => {
      const at = new Vector3(geyser.tile.x, LIFT, geyser.tile.y);
      const mesh: Object3D = pool();
      mesh.position.copy(at);
      mesh.rotation.y = i * 2;
      this.model.add(mesh);
      return { geyser, at, bubbles: 0, steam: 0 };
    });
    if (this.shown.length > 0) this.model.add(this.bubbles.model, this.steam.model);
  }

  update(world: WorldView, seconds: number, events: readonly GameEvent[]): void {
    if (this.shown.length === 0) return;
    for (const shown of this.shown) {
      const { stage, share } = geyserState(world, shown.geyser);
      const { bubbles, steam } = rates[stage];
      const at = shown.at.clone().setY(0.07);
      shown.bubbles += MathUtils.lerp(...bubbles, share) * seconds;
      for (; shown.bubbles >= 1; shown.bubbles--) this.bubbles.rise(at, 0.24, 0.35);
      shown.steam += MathUtils.lerp(...steam, share) * seconds;
      for (; shown.steam >= 1; shown.steam--) this.steam.rise(at, 0.2, 1.1);
    }
    for (const event of events) {
      if (event.type === 'geyserBlew')
        this.blow(new Vector3(event.tile.x, 0.05, event.tile.y), world);
    }
    this.bubbles.update(seconds);
    this.steam.update(seconds);
  }

  clear(): void {
    this.bubbles.clear();
    this.steam.clear();
  }

  private blow(at: Vector3, { level }: WorldView): void {
    const drops = new Puffs(
      {
        shape: roundPuff,
        colors: [0xffffff, 0xbdf1ee],
        size: 0.07,
        life: 1,
        gravity: 7,
        bright: true,
      },
      DROPS,
    );
    drops.burst(at, DROPS, 1.1, 5);
    drops.finish();
    this.effects.add(new Column(at));
    this.effects.add(drops);
    this.effects.add(new Ring(at, level.map.geysers?.radius ?? 0, 0.5, 0xe6faf6));
    this.steam.burst(at.clone().setY(0.5), 16, 0.45);
  }
}
