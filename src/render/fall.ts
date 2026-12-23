import { type Group, MathUtils, Quaternion, Vector3 } from 'three';
import type { Effect } from './effects';

interface Style {
  /** Seconds until it is down. */
  readonly tip: number;
  /** Half its thickness when it lies on its side, in tiles before scaling. */
  readonly halfWidth: number;
}

const styles: Readonly<Record<string, Style>> = {
  compy: { tip: 0.3, halfWidth: 0.14 },
  raptor: { tip: 0.4, halfWidth: 0.14 },
  triceratops: { tip: 0.6, halfWidth: 0.28 },
};

/** Seconds it lies still, and then takes to sink into the ground. */
const LIE = 0.3;
const SINK = 0.35;

const forwards = new Vector3(1, 0, 0);

/** A defeated dino tipping onto its side, and then sinking out of sight. */
export class Fall implements Effect {
  readonly model: Group;
  private readonly style: Style;
  private readonly side: number;
  private readonly ground: number;
  private readonly heading: Quaternion;
  private age = 0;

  /** Takes over the model where it stands. `side` is 1 or -1. */
  constructor(model: Group, id: string, side: number) {
    const style = styles[id];
    if (!style) throw new Error(`No way to fall for the dino '${id}'`);
    this.model = model;
    this.style = style;
    this.side = side;
    this.ground = model.position.y;
    this.heading = model.quaternion.clone();
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { tip, halfWidth } = this.style;
    const scale = this.model.scale.x;
    const tipped = Math.min(1, this.age / tip);
    const sunk = MathUtils.clamp((this.age - tip - LIE) / SINK, 0, 1);

    // Starts slowly and speeds up, as falling things do.
    const lean = (Math.PI / 2) * tipped ** 2;
    const roll = new Quaternion().setFromAxisAngle(forwards, lean * this.side);
    this.model.quaternion.copy(this.heading).multiply(roll);
    // Lying on its side, half of it would otherwise be under the ground.
    const lift = halfWidth * scale * Math.sin(lean);
    this.model.position.y = this.ground + lift - (2 * halfWidth + 0.15) * scale * sunk ** 2;
    return this.age < tip + LIE + SINK;
  }
}
