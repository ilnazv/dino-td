import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type Object3D, type Vector3 } from 'three';

/** Something short-lived that is only for show. */
export interface Effect {
  readonly model: Object3D;
  /** Moves it along, and returns whether it is still going. */
  update(seconds: number): boolean;
}

/** Plays effects until they end. They run on the view's clock, so they outlast the end of a wave. */
export class Effects {
  readonly model = new Group();
  private readonly playing = new Set<Effect>();

  add(effect: Effect): void {
    this.playing.add(effect);
    this.model.add(effect.model);
  }

  update(seconds: number): void {
    // Copied, because an effect can start another one as it ends.
    for (const effect of [...this.playing]) {
      if (effect.update(seconds)) continue;
      this.playing.delete(effect);
      this.model.remove(effect.model);
    }
  }

  clear(): void {
    this.playing.clear();
    this.model.clear();
  }
}

/** What flies apart, and how. */
interface Chips {
  readonly material: MeshStandardMaterial;
  readonly count: number;
  readonly size: number;
  /** Tiles per second. */
  readonly speed: number;
  readonly seconds: number;
}

export const spearChips: Chips = {
  material: new MeshStandardMaterial({ color: 0xffe9b0, flatShading: true }),
  count: 7,
  size: 0.19,
  speed: 1.9,
  seconds: 0.3,
};
export const stoneChips: Chips = {
  material: new MeshStandardMaterial({ color: 0x6b6459, flatShading: true }),
  count: 9,
  size: 0.16,
  speed: 2.3,
  seconds: 0.5,
};
export const woodChips: Chips = {
  material: new MeshStandardMaterial({ color: 0x8a5a34, flatShading: true }),
  count: 9,
  size: 0.15,
  speed: 2,
  seconds: 0.55,
};

const GRAVITY = 7;
const chipShape = new BoxGeometry(1, 1, 1);

/** Chips flying apart from a hit, shrinking until they are gone. */
export class Burst implements Effect {
  readonly model = new Group();
  private readonly chips: Chips;
  private age = 0;

  constructor(at: Vector3, chips = spearChips) {
    this.chips = chips;
    this.model.position.copy(at);
    for (let i = 0; i < chips.count; i++) {
      this.model.add(new Mesh(chipShape, chips.material));
    }
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { count, size, speed, seconds: length } = this.chips;
    const reach = speed * this.age;
    this.model.children.forEach((chip, i) => {
      const angle = (i / count) * 2 * Math.PI;
      // Every other chip flies higher, so they do not form a flat ring.
      const rise = (i % 2 === 0 ? 1.4 : 0.6) * reach - (GRAVITY * this.age ** 2) / 2;
      chip.position.set(Math.cos(angle) * reach, rise, Math.sin(angle) * reach);
      chip.rotation.set(angle + this.age * 9, angle, 0);
      chip.scale.setScalar(size * Math.max(0, 1 - this.age / length));
    });
    return this.age < length;
  }
}
