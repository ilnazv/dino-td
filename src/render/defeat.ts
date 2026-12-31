import { DodecahedronGeometry, Group, MathUtils, Mesh, Quaternion, Vector3 } from 'three';
import type { DinoModel } from './dino';
import type { Defeat } from './dinos/defeats';
import { type Effect, puffMaterial } from './effects';

/** Seconds it lies still, and then takes to sink into the ground. */
const LIE = 0.3;
const SINK = 0.35;
/** Seconds that one that vanishes is kept after that. */
const GONE = 0.05;
/** Seconds in which one gets to the ground that was above it. */
const LANDS = 0.2;
/** How much deeper it sinks than it is thick, for what sticks out, such as horns and crests. */
const SPARE = 0.8;

const PUFFS = 8;
const PUFF_SECONDS = 0.5;
const puffShape = new DodecahedronGeometry(1);

const xAxis = new Vector3(1, 0, 0);
const yAxis = new Vector3(0, 1, 0);
const zAxis = new Vector3(0, 0, 1);

/** A defeated dino, from the hit until it is out of sight. */
export class DefeatShow implements Effect {
  readonly model = new Group();
  private readonly dino: DinoModel;
  private readonly defeat: Defeat;
  private readonly side: number;
  private readonly start: Vector3;
  private readonly heading: Quaternion;
  private readonly dust: readonly Dust[];
  private age = 0;

  /** Takes over the dino where it stands. `side` is 1 or -1. */
  constructor(dino: DinoModel, defeat: Defeat, side: number) {
    this.dino = dino;
    this.defeat = defeat;
    this.side = side;
    this.start = dino.model.position.clone();
    this.heading = dino.model.quaternion.clone();
    const { scale } = dino;
    this.dust = defeat.dust.map(([at, size, ahead]) => {
      const from = new Vector3(ahead * scale, 0.05, 0).applyQuaternion(this.heading);
      return new Dust(from.add(this.start), at, size, scale);
    });
    this.model.add(dino.model, ...this.dust.map(({ model }) => model));
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { age, defeat } = this;
    this.place();
    // Not `some`, which would stop at the first that is still going.
    const dusty = this.dust.filter((dust) => dust.update(age)).length > 0;
    return dusty || age < defeat.down + (defeat.vanishes ? GONE : LIE + SINK);
  }

  private place(): void {
    const { age, defeat, dino, heading, start } = this;
    const { model, size } = dino;
    const { scale } = dino;
    const frame = defeat.frame(age, size, this.side);
    const { x = 0, up = 0, roll = 0, pitch = 0, yaw = 0, squash = [1, 1] } = frame;
    dino.foldingWings?.fold(Math.max(0, 1 - age / LANDS));
    dino.pose(frame.pose);
    if (frame.legs) dino.dangle(frame.legs);
    else dino.stand();

    const [tall, wide] = squash;
    model.scale.set(scale * wide, scale * tall, scale * wide);
    model.quaternion
      .copy(heading)
      .multiply(new Quaternion().setFromAxisAngle(yAxis, yaw))
      .multiply(new Quaternion().setFromAxisAngle(zAxis, pitch))
      .multiply(new Quaternion().setFromAxisAngle(xAxis, roll));
    // It turns around its middle, not around the ground.
    const middle = size.middle * scale;
    model.position
      .set(x * scale, 0, 0)
      .applyQuaternion(heading)
      .add(start)
      .sub(new Vector3(0, middle * tall, 0).applyQuaternion(model.quaternion));
    const sunk = defeat.vanishes ? 0 : MathUtils.clamp((age - defeat.down - LIE) / SINK, 0, 1);
    // One that was still falling lands.
    model.position.y -= Math.max(0, start.y) * Math.min(1, age / LANDS) ** 2;
    model.position.y += middle + up * scale - (2 * size.halfWidth + SPARE) * scale * sunk ** 2;
  }
}

/** Dust that flies up all around where something hits the ground. */
class Dust {
  readonly model = new Group();
  private readonly at: number;
  private readonly size: number;
  private readonly scale: number;

  /** `at` is when it flies up. */
  constructor(from: Vector3, at: number, size: number, scale: number) {
    this.at = at;
    this.size = size;
    this.scale = scale;
    this.model.position.copy(from);
    for (let i = 0; i < PUFFS; i++) this.model.add(new Mesh(puffShape, puffMaterial));
  }

  /** Returns whether there is still some to come. */
  update(age: number): boolean {
    const { at, size, scale, model } = this;
    const life = (age - at) / PUFF_SECONDS;
    model.visible = life > 0 && life < 1;
    if (!model.visible) return life <= 0;
    const out = 1 - (1 - life) ** 3;
    const grown = Math.sin(Math.PI * Math.min(1, life * 0.85 + 0.15));
    model.children.forEach((puff, i) => {
      const angle = (i / PUFFS) * 2 * Math.PI + at * 9;
      // Uneven, so that the puffs do not form a neat ring.
      const far = size * (i % 2 ? 1.25 : 0.85) * (0.6 + scale * 0.5) * out;
      puff.position.set(Math.cos(angle) * far, 0.16 * out, Math.sin(angle) * far);
      puff.rotation.set(life * 2, angle, 0);
      puff.scale.setScalar(size * scale * (i % 3 ? 0.26 : 0.36) * grown);
    });
    return true;
  }
}
