import {
  type BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from 'three';
import type { WorldView } from '../sim/worldView';
import { Hornets } from './hornets';

const HORNET_SIZE = 0.95;
/** Hornets for each point of damage that a swarm does in a second. */
const CROWD = 0.75;
const HEIGHT = 0.8;
/** Seconds in which they come out of the nest, and in which they leave. */
const COME = 0.25;
const LEAVE = 0.5;
const RING_OPACITY = 0.6;
const ringShape = new RingGeometry(0.965, 1, 56).rotateX(-Math.PI / 2);

interface Shown {
  readonly model: Group;
  readonly hornets: Hornets;
  readonly ring: Mesh<BufferGeometry, MeshBasicMaterial>;
  readonly radius: number;
  age: number;
  /** Seconds since it left the world, or 0. */
  gone: number;
}

/** Draws the swarms in the world, each with a thin ring around where it stings. */
export class Swarms {
  readonly model = new Group();
  private readonly shown = new Map<number, Shown>();

  update(world: Pick<WorldView, 'swarms'>, seconds: number): void {
    const present = new Set<number>();
    for (const { id, at, swarm } of world.swarms) {
      present.add(id);
      const shown = this.shown.get(id) ?? this.add(id, swarm.radius, swarm.harmPerSecond);
      shown.model.position.set(at.x, 0, at.y);
    }
    for (const [id, shown] of this.shown) {
      shown.age += seconds;
      if (!present.has(id)) shown.gone += seconds;
      const share = Math.min(1, shown.age / COME) * MathUtils.clamp(1 - shown.gone / LEAVE, 0, 1);
      shown.hornets.fly(new Vector3(), shown.radius, HEIGHT, id * 1.7 + shown.age, share);
      shown.ring.material.opacity = RING_OPACITY * share;
      if (shown.gone >= LEAVE) this.remove(id, shown);
    }
  }

  clear(): void {
    for (const [id, shown] of this.shown) this.remove(id, shown);
  }

  private add(id: number, radius: number, harmPerSecond: number): Shown {
    const hornets = new Hornets(Math.round(CROWD * harmPerSecond), HORNET_SIZE);
    const material = new MeshBasicMaterial({
      color: 0xffc81f,
      transparent: true,
      depthWrite: false,
    });
    const ring = new Mesh(ringShape, material);
    ring.position.y = 0.03;
    ring.scale.setScalar(radius);
    const model = new Group();
    model.add(hornets.model, ring);
    this.model.add(model);
    const shown = { model, hornets, ring, radius, age: 0, gone: 0 };
    this.shown.set(id, shown);
    return shown;
  }

  private remove(id: number, { model, hornets, ring }: Shown): void {
    this.model.remove(model);
    hornets.model.dispose();
    ring.material.dispose();
    this.shown.delete(id);
  }
}
