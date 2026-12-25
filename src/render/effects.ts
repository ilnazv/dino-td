import {
  BoxGeometry,
  CircleGeometry,
  DodecahedronGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Vector3,
} from 'three';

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
/** Bits that come off an object that is being cleared. */
export const clearingChips: Chips = {
  material: new MeshStandardMaterial({ color: 0xc9ad80, flatShading: true }),
  count: 9,
  size: 0.13,
  speed: 1.7,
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

const DUST_SECONDS = 0.6;
/** How long the dust takes to spread over the area that was hit. */
const SPREAD_SECONDS = 0.12;
const PUFFS = 11;
const PUFF_RADIUS = 0.24;
const MARK_OPACITY = 0.55;
const puffShape = new DodecahedronGeometry(PUFF_RADIUS);
export const puffMaterial = new MeshStandardMaterial({ color: 0xe6cfa3, flatShading: true });
const markShape = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);

/** Dust thrown up around a landing stone. The mark on the ground is exactly the area that was hit. */
export class DustCloud implements Effect {
  readonly model = new Group();
  private readonly mark: Mesh;
  /** Its own, because it fades. */
  private readonly markMaterial = new MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    depthWrite: false,
  });
  private readonly puffs: readonly Mesh[];
  private readonly radius: number;
  private age = 0;

  constructor(at: Vector3, radius: number) {
    this.radius = radius;
    this.model.position.copy(at);
    this.mark = new Mesh(markShape, this.markMaterial);
    this.mark.position.y = 0.03;
    this.puffs = Array.from({ length: PUFFS }, () => new Mesh(puffShape, puffMaterial));
    this.model.add(this.mark, ...this.puffs);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const life = Math.min(1, this.age / DUST_SECONDS);
    const spread = MathUtils.smoothstep(this.age, 0, SPREAD_SECONDS);
    this.mark.scale.setScalar(Math.max(0.01, this.radius * spread));
    this.markMaterial.opacity = MARK_OPACITY * (1 - life ** 2);
    // Fast at first, then slowing down. They start apart, or they would flicker inside each other.
    const eased = 0.3 + 0.7 * (1 - (1 - life) ** 3);
    this.puffs.forEach((puff, i) => {
      const angle = (i / PUFFS) * 2 * Math.PI;
      // Uneven, so that the puffs do not form a neat ring.
      const reach = this.radius * (0.5 + 0.35 * ((i * 0.618) % 1)) * eased;
      puff.position.set(Math.cos(angle) * reach, 0.1 + 0.4 * eased, Math.sin(angle) * reach);
      puff.rotation.set(angle, angle * 2, life);
      puff.scale.setScalar(Math.max(0.01, spread * (1 - life ** 1.5)));
    });
    if (life < 1) return true;
    this.markMaterial.dispose();
    return false;
  }
}

const DENT_SECONDS = 1.3;
const DENT_RADIUS = 0.32;
const DENT_OPACITY = 0.6;
/** Just above the mark of the dust. */
const DENT_HEIGHT = 0.035;

/** A dark spot where a boulder hit the ground, which fades. */
export class Dent implements Effect {
  readonly model: Mesh;
  private readonly material = new MeshBasicMaterial({
    color: 0x6b4a2c,
    transparent: true,
    depthWrite: false,
  });
  private age = 0;

  /** `size` is how many times as wide it is as the catapult's. */
  constructor(at: Vector3, size = 1) {
    this.model = new Mesh(markShape, this.material);
    this.model.position.copy(at).setY(DENT_HEIGHT);
    this.model.scale.setScalar(DENT_RADIUS * size);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    this.material.opacity = DENT_OPACITY * Math.max(0, 1 - (this.age / DENT_SECONDS) ** 2);
    if (this.age < DENT_SECONDS) return true;
    this.material.dispose();
    return false;
  }
}
