import type { PathPoint } from '../sim/path';
import type { DinoModel } from './dino';
import type { Effect } from './effects';
import { EXIT_WALK } from './jungleLayout';

/** Something for a dino to do once it has walked this many tiles through the village. */
export interface Stop {
  readonly at: number;
  readonly reach: () => void;
}

/** A dino that got through, walking on through the village and into the jungle behind it. */
export class Raid implements Effect {
  readonly model;
  private readonly dino: DinoModel;
  private readonly from: PathPoint;
  private readonly speed: number;
  /** Tiles walked along the whole path, so that its steps carry on without a jump. */
  private readonly before: number;
  private stops: readonly Stop[];
  private walked = 0;

  /** Takes over the dino. `speed` is in tiles per second. */
  constructor(
    dino: DinoModel,
    speed: number,
    from: PathPoint,
    before: number,
    stops: readonly Stop[] = [],
  ) {
    this.stops = stops;
    this.dino = dino;
    this.model = dino.model;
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
    const reached = this.stops.filter(({ at }) => at <= this.walked);
    this.stops = this.stops.filter(({ at }) => at > this.walked);
    for (const { reach } of reached) reach();
    return this.walked < EXIT_WALK;
  }
}
