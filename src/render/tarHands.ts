import { MathUtils, type Mesh, type Vector3 } from 'three';
import type { Effect } from './effects';
import { colors, Kit, once } from './towers/kit';

const { clamp } = MathUtils;

/** Fits a dino that is 0.2 tiles wide to each side. */
const createGrip = once(() =>
  new Kit().ball([0, 0.02, 0], 0.4, colors.tar, [1.15, 0.16, 1]).around(6, (kit, i) => {
    kit.bend(
      [
        [0.4, 0, 0],
        [0.42, 0.2 + 0.05 * (i % 2), 0],
        [0.28, 0.36 + 0.06 * (i % 2), 0.03],
      ],
      (t) => 0.075 - 0.045 * t,
      (ring) => (ring > 4 ? colors.tarLight : colors.tar),
      5,
    );
  }),
);
/** Seconds to reach up, and to sink back. */
const GRAB = 0.12;
const LET_GO = 0.2;

/** Tar that reaches up and holds on to the feet of a dino. */
export class TarHands implements Effect {
  readonly model: Mesh = createGrip();
  private readonly at: Vector3;
  private readonly size: number;
  private readonly isHeld: () => boolean;
  private age = 0;
  private released = 0;

  /** `at` is where the dino is, also once it moves, and `halfWidth` how wide it is to each side. */
  constructor(at: Vector3, halfWidth: number, isHeld: () => boolean) {
    this.at = at;
    this.size = halfWidth / 0.2;
    this.isHeld = isHeld;
    this.model.name = 'tar hands';
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    if (!this.isHeld()) this.released += seconds;
    // Stays where it is once it lets go.
    else this.model.position.copy(this.at);
    const grown = Math.min(clamp(this.age / GRAB, 0, 1), clamp(1 - this.released / LET_GO, 0, 1));
    const pull = 1 + 0.08 * Math.sin(this.age * 26);
    this.model.scale.set(this.size, Math.max(0.01, grown * pull * this.size), this.size);
    return this.released < LET_GO;
  }
}
