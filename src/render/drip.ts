import { DodecahedronGeometry, type Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Effect, Effects } from './effects';

/** Tiles a slowed dino walks between two drips. */
const SPACING = 0.2;
/** Where drips leave a dino, before scaling. */
const BODY_HEIGHT = 0.4;
const BODY_SIDE = 0.12;
const GRAVITY = 7;
const SPLAT_SECONDS = 0.7;

const shape = new DodecahedronGeometry(0.055);
const material = new MeshStandardMaterial({ color: 0x2a2430, flatShading: true });

/** A drop of tar that falls to the ground and stays there a moment. */
export class Drip implements Effect {
  readonly model = new Mesh(shape, material);
  private readonly height: number;
  private age = 0;

  constructor(from: Vector3) {
    this.height = from.y;
    this.model.position.copy(from);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const landed = this.age - Math.sqrt((2 * this.height) / GRAVITY);
    this.model.position.y = Math.max(0, this.height - (GRAVITY * this.age ** 2) / 2);
    if (landed > 0) splat(this.model.scale, Math.min(1, landed / SPLAT_SECONDS));
    return landed < SPLAT_SECONDS;
  }
}

/** The size of a drip on the ground: flat, wide and shrinking. `gone` runs from 0 to 1. */
function splat(size: Vector3, gone: number): void {
  const width = Math.max(0.01, 2.2 * (1 - gone ** 2));
  size.set(width, 0.25, width);
}

/** Makes one dino drip while it is slowed. It drips by distance, so it stops when the dino does. */
export class Dripper {
  private last = Number.NEGATIVE_INFINITY;
  private side = 1;

  update(dino: Group, distance: number, slowed: boolean, effects: Effects): void {
    if (!slowed || distance - this.last < SPACING) return;
    this.last = distance;
    this.side = -this.side;
    const from = new Vector3(0, BODY_HEIGHT, this.side * BODY_SIDE)
      .multiply(dino.scale)
      .applyQuaternion(dino.quaternion)
      .add(dino.position);
    effects.add(new Drip(from));
  }
}
