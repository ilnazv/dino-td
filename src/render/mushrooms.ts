import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three';
import { isOut } from '../sim/light';
import { canWake, isAwake } from '../sim/mushrooms';
import type { MapDef, Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { plantShape } from './themes/jungle/plants';

const SIZE = { height: 1.5, width: 0.62 } as const;
/** How bright it is asleep, and how much lower it hangs then. */
const ASLEEP = { bright: 0.4, low: 0.78 } as const;
/** One that may be woken gets brighter and darker again, this many times in a second. */
const PULSE = { from: 0.55, to: 0.95, perSecond: 0.45 } as const;
/** Seconds in which it wakes or falls asleep. */
const TURNS = 0.35;

/** One of the mushrooms of a dark map, which gives light only while it is awake. */
class Mushroom {
  readonly model = new Group();
  private readonly paint = new MeshBasicMaterial({ vertexColors: true });
  private readonly plant: Mesh;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private time = 0;
  /** From 0 asleep to 1 awake. */
  private awake = 0;

  constructor(
    readonly at: Vec2,
    choice: number,
  ) {
    const { positions, colors } = plantShape('glowcap', choice);
    const shape = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(positions, 3))
      .setAttribute('color', new Float32BufferAttribute(colors, 3))
      .scale(SIZE.width, SIZE.height, SIZE.width);
    this.plant = new Mesh(shape, this.paint);
    this.ring = new Mesh(
      new RingGeometry(0.5, 0.56, 32).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: 0xffc8f0, transparent: true, depthWrite: false }),
    );
    this.ring.position.y = 0.15;
    this.model.add(this.plant, this.ring);
    this.model.position.set(at.x, 0, at.y);
  }

  update(world: WorldView, seconds: number): void {
    this.time += seconds;
    const [awake, ready] = [isAwake(world, this.at), canWake(world, this.at)];
    const step = seconds / TURNS;
    this.awake = Math.min(1, Math.max(0, this.awake + (awake ? step : -step)));
    const wave = 0.5 - 0.5 * Math.cos(this.time * PULSE.perSecond * 2 * Math.PI);
    const calls = PULSE.from + (PULSE.to - PULSE.from) * wave;
    const rest = ready ? calls : ASLEEP.bright;
    this.paint.color.setScalar(isOut(world, this.at) ? 0.1 : rest + (1.25 - rest) * this.awake);
    this.plant.scale.y = ASLEEP.low + (1 - ASLEEP.low) * this.awake;
    this.ring.visible = ready;
    this.ring.material.opacity = 0.35 + 0.5 * wave;
  }
}

/** All mushrooms of a map. Those that may be woken have a ring around their foot, and pulse. */
export class Mushrooms {
  private readonly all: readonly Mushroom[];

  constructor({ dark }: MapDef) {
    const places = dark?.lights.filter(({ kind }) => kind === 'mushroom') ?? [];
    this.all = places.map(({ at }, i) => new Mushroom(at, (i % 3) * 0.4));
  }

  get models(): readonly Group[] {
    return this.all.map(({ model }) => model);
  }

  update(world: WorldView, seconds: number): void {
    for (const mushroom of this.all) mushroom.update(world, seconds);
  }
}
