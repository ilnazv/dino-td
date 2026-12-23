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

const BURST_SECONDS = 0.3;
const CHIPS = 7;
const CHIP_SIZE = 0.19;
/** Tiles per second. */
const CHIP_SPEED = 1.9;
const GRAVITY = 7;
const chipShape = new BoxGeometry(CHIP_SIZE, CHIP_SIZE, CHIP_SIZE);
const chipMaterial = new MeshStandardMaterial({ color: 0xffe9b0, flatShading: true });

/** Chips flying apart from a hit, shrinking until they are gone. */
export class Burst implements Effect {
  readonly model = new Group();
  private age = 0;

  constructor(at: Vector3) {
    this.model.position.copy(at);
    for (let i = 0; i < CHIPS; i++) this.model.add(new Mesh(chipShape, chipMaterial));
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const reach = CHIP_SPEED * this.age;
    this.model.children.forEach((chip, i) => {
      const angle = (i / CHIPS) * 2 * Math.PI;
      // Every other chip flies higher, so they do not form a flat ring.
      const rise = (i % 2 === 0 ? 1.4 : 0.6) * reach - (GRAVITY * this.age ** 2) / 2;
      chip.position.set(Math.cos(angle) * reach, rise, Math.sin(angle) * reach);
      chip.rotation.set(angle + this.age * 9, angle, 0);
      chip.scale.setScalar(Math.max(0, 1 - this.age / BURST_SECONDS));
    });
    return this.age < BURST_SECONDS;
  }
}
