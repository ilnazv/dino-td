import { Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, type Vector3 } from 'three';
import type { Effect } from '../../../effects';
import { rand } from '../../../noise';

const GRAVITY = 7;
const shape = new IcosahedronGeometry(1, 0);
const materials = new Map<number, MeshStandardMaterial>();

function materialOf(color: number): MeshStandardMaterial {
  const known = materials.get(color);
  if (known) return known;
  const made = new MeshStandardMaterial({ color, flatShading: true });
  materials.set(color, made);
  return made;
}

export interface SprayOptions {
  readonly colors: readonly number[];
  readonly count: number;
  readonly size: number;
  /** Tiles per second to the side and up. */
  readonly speed: number;
  readonly rise: number;
  /** Radians on the ground that it flies towards, and how far it spreads to both sides. */
  readonly towards: number;
  readonly spread: number;
}

/** Bits that fly to one side, such as wood chips or water, and lie still for a moment where they land. */
export class Spray implements Effect {
  readonly model = new Group();
  private readonly options: SprayOptions;
  private readonly from: Vector3;
  private readonly seed: number;
  private age = 0;

  constructor(from: Vector3, seed: number, options: SprayOptions) {
    this.from = from;
    this.seed = seed;
    this.options = options;
    for (let i = 0; i < options.count; i++) {
      const color = options.colors[i % options.colors.length] ?? 0xffffff;
      this.model.add(new Mesh(shape, materialOf(color)));
    }
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { size, speed, rise, towards, spread } = this.options;
    let flying = false;
    this.model.children.forEach((bit, i) => {
      const chance = (choice: number) => rand(this.seed, i, choice);
      const up = rise * (0.6 + 0.8 * chance(1));
      // Until it is back on the ground.
      const flight = (up + Math.sqrt(up ** 2 + 2 * GRAVITY * this.from.y)) / GRAVITY;
      const time = Math.min(this.age, flight);
      const angle = towards + (chance(2) * 2 - 1) * spread;
      const reach = speed * (0.5 + chance(3)) * time;
      bit.position.set(
        this.from.x + Math.cos(angle) * reach,
        this.from.y + up * time - (GRAVITY * time ** 2) / 2 + size * 0.3,
        this.from.z + Math.sin(angle) * reach,
      );
      bit.rotation.set(time * 9 + i, time * 7, i);
      const left = 1 - Math.max(0, this.age - flight) / 0.35;
      bit.scale.setScalar(Math.max(0.001, size * (0.6 + 0.7 * chance(4)) * Math.min(1, left)));
      if (left > 0) flying = true;
    });
    return flying;
  }
}
