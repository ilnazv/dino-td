import { Group, Mesh, MeshBasicMaterial } from 'three';
import { type PathPoint, pathLength, pointAt } from '../../../sim/path';
import type { Vec2 } from '../../../sim/types';
import { shapeOf } from '../../bake';
import { besideRoad, GROUND_LEVEL } from './jungleLayout';
import { villager } from './villageParts';

/** Where each one stands and the way it runs to hide among the trees, along and aside from the road. */
const villagers = [
  {
    clothes: 0x4f7fa8,
    way: [
      [5, -1.3],
      [5.65, -2.4],
      [5.65, -7],
    ],
  },
  {
    clothes: 0xa8483a,
    way: [
      [6.9, 0.95],
      [5.75, 2.4],
      [5.75, 5.6],
    ],
  },
  {
    clothes: 0x7a8f3c,
    way: [
      [6.3, -1.05],
      [5.75, -2.2],
      [5.75, -7],
    ],
  },
] as const;

/** Tiles per second. */
const RUN = 3;
const WALK = 1.2;
/** Seconds without dinos until they dare to come back. */
const WAIT = 1.5;

/** The people of the village, who hide in the jungle from the dinos. */
export class Villagers {
  readonly model = new Group();
  private readonly people: readonly { readonly model: Mesh; readonly way: readonly Vec2[] }[];
  /** Tiles that they are from home, along their way. */
  private away = 0;
  private calm = 0;

  constructor(exit: PathPoint) {
    const material = new MeshBasicMaterial({ vertexColors: true });
    this.people = villagers.map(({ clothes, way }) => ({
      model: new Mesh(shapeOf(villager(clothes)), material),
      way: way.map(([x, z]) => besideRoad(exit, x, z)),
    }));
    this.model.add(...this.people.map(({ model }) => model));
    this.place();
  }

  /** `danger` is whether dinos are about, and `home` whether there is a village to come back to. */
  update(seconds: number, danger: boolean, home: boolean): void {
    this.calm = danger ? 0 : this.calm + seconds;
    const furthest = Math.max(...this.people.map(({ way }) => pathLength(way)));
    if (danger) this.away = Math.min(furthest, this.away + RUN * seconds);
    else if (home && this.calm > WAIT) this.away = Math.max(0, this.away - WALK * seconds);
    this.place();
  }

  reset(): void {
    this.away = this.calm = 0;
    this.place();
  }

  private place(): void {
    for (const { model, way } of this.people) {
      const { x, y } = pointAt(way, this.away);
      // They bounce as they run.
      model.position.set(x, GROUND_LEVEL + 0.07 * Math.abs(Math.sin(this.away * 5)), y);
      model.visible = this.away < pathLength(way);
    }
  }
}
