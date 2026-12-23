import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { PathPoint } from '../sim/path';
import type { MapDef } from '../sim/types';
import type { World } from '../sim/world';
import { bake, type Part } from './bake';
import type { DinoModel } from './dino';
import { Burst, type Effects, woodChips } from './effects';
import { exitOf, GROUND_LEVEL } from './jungleLayout';
import { Raid } from './raid';
import { DustCloud } from './stone';
import { type Breakable, breakOrder, unbreakable } from './villageParts';

/**
 * The village that the dinos are after, where the road leaves the map. Its damage follows the lives
 * lost: each dino that gets through breaks the next things in `breakOrder` as it reaches them.
 */
export class Village {
  readonly model = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true }));
  private readonly exit: PathPoint;
  private readonly effects: Effects;
  /** How many times each thing has been broken. */
  private readonly damage = new Map<Breakable, number>();
  /** How far in `breakOrder` things are broken, or have a dino on its way to them. */
  private claimed = 0;

  constructor(map: MapDef, effects: Effects) {
    this.exit = exitOf(map);
    this.effects = effects;
    this.build();
  }

  /** Lets in a dino that got through, after walking `distance` along the path. */
  enter(dino: DinoModel, speed: number, distance: number, { lives, level }: World): void {
    const lost = 1 - lives / level.startingLives;
    const due = Math.round(lost * breakOrder.length);
    const targets = breakOrder.slice(this.claimed, due);
    this.claimed = Math.max(this.claimed, due);
    const stops = targets.map((target) => ({ at: target.x, reach: () => this.break(target) }));
    this.effects.add(new Raid(dino, speed, this.exit, distance, stops));
  }

  /** Makes it whole again. */
  reset(): void {
    this.damage.clear();
    this.claimed = 0;
    this.build();
  }

  private break(thing: Breakable): void {
    this.damage.set(thing, (this.damage.get(thing) ?? 0) + 1);
    this.build();
    const { x, y, heading } = this.exit;
    const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
    const at = new Vector3(
      x + thing.x * cos - thing.z * sin,
      GROUND_LEVEL,
      y + thing.x * sin + thing.z * cos,
    );
    this.effects.add(new DustCloud(at, thing.size));
    this.effects.add(new Burst(at.clone().setY(0.2), woodChips));
  }

  /** Joins everything into one shape. It is built facing +x and then turned to the road's direction. */
  private build(): void {
    const things = [...new Set(breakOrder)];
    const parts: Part[] = [
      ...unbreakable(),
      ...things.flatMap((thing) => thing.states[this.damage.get(thing) ?? 0]?.() ?? []),
    ];
    const { x, y, heading } = this.exit;
    for (const [shape] of parts) shape.rotateY(-heading).translate(x, GROUND_LEVEL, y);
    const { positions, colors } = bake(parts);
    this.model.geometry.dispose();
    this.model.geometry = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(positions, 3))
      .setAttribute('color', new Float32BufferAttribute(colors, 3));
  }
}
