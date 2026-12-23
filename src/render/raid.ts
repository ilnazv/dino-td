import type { PathPoint } from '../sim/path';
import type { EnemyKind } from '../sim/types';
import { DinoModel } from './dino';
import type { Effect } from './effects';
import { EXIT_WALK } from './jungleLayout';

/** A dino that got through, walking on through the village and into the jungle behind it. */
export class Raid implements Effect {
  readonly model;
  private readonly dino: DinoModel;
  private readonly from: PathPoint;
  private readonly speed: number;
  /** Tiles walked along the whole path, so that its steps carry on without a jump. */
  private readonly before: number;
  private walked = 0;

  constructor(kind: EnemyKind, speed: number, from: PathPoint, before: number) {
    this.dino = new DinoModel(kind);
    this.model = this.dino.model;
    this.speed = speed;
    this.from = from;
    this.before = before;
    this.model.rotation.y = -from.heading;
    this.update(0);
  }

  update(seconds: number): boolean {
    this.walked += this.speed * seconds;
    const { x, y, heading } = this.from;
    this.model.position.set(
      x + Math.cos(heading) * this.walked,
      0,
      y + Math.sin(heading) * this.walked,
    );
    this.dino.walk(this.before + this.walked);
    return this.walked < EXIT_WALK;
  }
}
