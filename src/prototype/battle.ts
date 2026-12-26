import {
  Color,
  Euler,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { enemies } from '../data/enemies';
import { DefeatShow } from '../render/defeat';
import { DinoModel } from '../render/dino';
import { Dripper } from '../render/drip';
import { Effects } from '../render/effects';
import { HealthBar } from '../render/healthBar';
import { roundPuff } from '../render/puffs';
import type { EnemyDef } from '../sim/types';

/** Dinos appear and leave this far along the road from the tower. */
const END = 3.4;
const GAME_CAMERA = new Quaternion().setFromEuler(new Euler(-0.6155, Math.PI / 4, 0, 'YXZ'));

/** Dinos of one kind that walk past, `gap` tiles apart. */
export interface Wave {
  readonly dino: string;
  readonly count: number;
  readonly gap: number;
}

const tint = (color: number, glow: number, strength: number) =>
  new MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    color: new Color(color),
    emissive: glow,
    emissiveIntensity: strength,
  });
const tints = {
  poison: tint(0x8fe07a, 0x3fae1c, 0.35),
  hot: tint(0xffb27a, 0xff4a00, 0.4),
  brewed: tint(0xe39bff, 0xa018c8, 0.35),
};

export interface Poison {
  readonly rate: number;
  readonly seconds: number;
  /** Tiles around it that are poisoned too when it dies. */
  readonly spreads?: number;
}

/** One dino of the fight, with what is being done to it. */
export class Foe {
  readonly dino: DinoModel;
  readonly bar: HealthBar;
  readonly dripper = new Dripper();
  health: number;
  sinceHit = Number.POSITIVE_INFINITY;
  poison: (Poison & { left: number }) | null = null;
  /** Tiles that it is still being thrown back. */
  push = 0;
  held = 0;
  /** Seconds that it stays slowed after leaving the tar. */
  sticky = 0;
  stickySlow = 0;
  /** What towers do to it in this moment. They set it again in every frame. */
  slow = 0;
  heat = 0;
  /** Harm by hornets per second. Swarms do not add up. */
  sting = 0;
  brewed = false;
  /** The share of its armor that is left, and how much more harm it takes. */
  armorLeft = 1;
  weakness = 1;
  constructor(
    readonly def: EnemyDef,
    public x: number,
    readonly lane: number,
  ) {
    this.dino = new DinoModel(def.id);
    this.bar = new HealthBar(this.dino.look.healthBar, GAME_CAMERA);
    this.health = def.health;
  }
  get at() {
    return { x: this.x, y: this.lane };
  }
  get spot(): Vector3 {
    return new Vector3(this.x, 0, this.lane);
  }
}

/** What a level of a tower does in a fight. The tower stands at the origin. */
export interface Fighter {
  readonly model: Group;
  update(battle: Battle, seconds: number): void;
}

/** A tower beside a road, and dinos that walk past again and again. It has the game's numbers. */
export class Battle {
  readonly model = new Group();
  readonly effects = new Effects();
  readonly fire = new Motes([0xffe36a, 0xff8a2a, 0xc8321a], 0.075, 0.45, true);
  readonly fumes = new Motes([0xc8ff7a, 0x6fcf2f, 0x3f8f1f], 0.055, 0.6, true);
  readonly magic = new Motes([0xffc2ff, 0xd44cff, 0x7a1fa8], 0.05, 0.7, true);
  foes: Foe[] = [];
  private rest = 0;
  private defeated = 0;
  /** Health of all dinos that are gone, and how much of it was taken. */
  private readonly score = { whole: 0, taken: 0 };
  private lastShare: number | null = null;

  constructor(
    private readonly fighters: readonly Fighter[],
    private readonly waves: readonly Wave[],
    readonly lane: number,
  ) {
    this.model.add(
      this.effects.model,
      this.fire.model,
      this.fumes.model,
      this.magic.model,
      ...fighters.map(({ model }) => model),
    );
    this.send();
  }

  update(seconds: number): void {
    for (const foe of this.foes) {
      Object.assign(foe, { slow: 0, heat: 0, sting: 0, brewed: false, armorLeft: 1, weakness: 1 });
    }
    for (const fighter of this.fighters) fighter.update(this, seconds);
    // Swarms sting here, so this comes before the dinos take their harm.
    this.effects.update(seconds);
    for (const foe of [...this.foes]) this.move(foe, seconds);
    for (const motes of [this.fire, this.fumes, this.magic]) motes.update(seconds);
    if (this.foes.length > 0) return;
    this.rest += seconds;
    if (this.rest > 0.9) this.send();
  }

  /** The dinos within reach that are furthest along. */
  inRange(range: number, from = { x: 0, y: 0 }): Foe[] {
    return this.foes
      .filter((f) => f.x > -END && Math.hypot(f.x - from.x, f.lane - from.y) <= range)
      .sort((a, b) => b.x - a.x);
  }

  hurt(foe: Foe, damage: number, ignoresArmor = false): void {
    if (foe.health <= 0) return;
    const armor = ignoresArmor ? 0 : foe.def.armor * foe.armorLeft;
    foe.health -= Math.max(0, damage - armor) * foe.weakness;
    foe.sinceHit = 0;
  }

  splash(at: Vector3, radius: number, damage: number, also?: (foe: Foe) => void): void {
    for (const foe of this.inRange(radius, { x: at.x, y: at.z })) {
      this.hurt(foe, damage);
      also?.(foe);
    }
  }

  private send(): void {
    this.rest = 0;
    const { whole, taken } = this.score;
    if (whole) this.lastShare = taken / whole;
    let x = -END;
    for (const { dino, count, gap } of this.waves) {
      const def = enemies.find(({ id }) => id === dino) as EnemyDef;
      for (let i = 0; i < count; i++) {
        const foe = new Foe(def, x, this.lane);
        this.foes.push(foe);
        this.model.add(foe.dino.model, foe.bar.model);
        x -= gap;
      }
      x -= 0.6;
    }
  }

  private move(foe: Foe, seconds: number): void {
    const { dino, bar, def } = foe;
    foe.held = Math.max(0, foe.held - seconds);
    foe.sticky = Math.max(0, foe.sticky - seconds);
    const slow = Math.max(foe.slow, foe.sticky > 0 ? foe.stickySlow : 0);
    if (foe.push > 0) {
      const step = Math.min(foe.push, 4 * seconds);
      foe.push -= step;
      foe.x -= step;
    } else if (foe.held <= 0) foe.x += def.speed * (1 - slow / 100) * seconds;

    if (foe.heat > 0) {
      foe.health -= foe.heat * foe.weakness * seconds;
      this.fire.some(18 * seconds, foe.spot.setY(0.12), 0.22, 1);
    }
    // Many small stings of 10, so armor stops most of each.
    const pierced = Math.max(0, 10 - def.armor * foe.armorLeft) / 10;
    foe.health -= foe.sting * pierced * foe.weakness * seconds;
    if (foe.poison) {
      foe.health -= foe.poison.rate * foe.weakness * seconds;
      foe.poison.left -= seconds;
      this.fumes.some(12 * seconds, foe.spot.setY(0.35), 0.2, 0.7);
      if (foe.poison.left <= 0 && foe.health > 0) foe.poison = null;
    }
    if (foe.brewed) this.magic.some(9 * seconds, foe.spot.setY(0.3), 0.25, 0.8);

    foe.sinceHit += seconds;
    dino.model.visible = foe.x > -END;
    dino.model.position.set(foe.x, 0, foe.lane);
    if (foe.health <= 0) {
      this.drop(foe);
      return;
    }
    dino.walk(foe.x + END);
    dino.paint(slow > 0, foe.sinceHit);
    if (foe.sinceHit > 0.1) {
      const own = foe.poison ? tints.poison : foe.heat ? tints.hot : foe.brewed ? tints.brewed : 0;
      if (own) {
        dino.model.traverse((part) => {
          if (part instanceof Mesh) part.material = own;
        });
      }
    }
    dino.flinch(foe.sinceHit);
    bar.update(foe.x, foe.lane, foe.health / def.health);
    if (!dino.model.visible) bar.model.visible = false;
    if (slow > 0 && dino.model.visible && !foe.heat && !foe.brewed) {
      foe.dripper.update(dino.model, foe.x, true, this.effects);
    }
    if (foe.x > END) this.remove(foe);
  }

  private drop(foe: Foe): void {
    this.remove(foe);
    foe.dino.flinch(Number.POSITIVE_INFINITY);
    const { defeats } = foe.dino.look;
    const n = this.defeated++;
    this.effects.add(
      new DefeatShow(foe.dino, defeats[n % defeats.length] ?? defeats[0], n % 2 ? 1 : -1),
    );
    const { poison } = foe;
    if (!poison?.spreads) return;
    // It bursts, and poisons whoever is near.
    this.fumes.some(34, foe.spot.setY(0.3), poison.spreads * 0.75, 0.9, true);
    for (const near of this.inRange(poison.spreads, foe.at)) {
      near.poison = { ...poison, left: poison.seconds };
    }
  }

  /** The share of the dinos' health that was taken, or null before the first group is gone. */
  get share(): number | null {
    return this.lastShare;
  }

  private remove(foe: Foe): void {
    this.score.whole += foe.def.health;
    this.score.taken += foe.def.health - Math.max(0, foe.health);
    this.foes = this.foes.filter((other) => other !== foe);
    this.model.remove(foe.dino.model, foe.bar.model);
  }
}

const matrix = new Matrix4();
const upright = new Quaternion();
const color = new Color();

/** Glowing specks that rise and fade, such as flames and fumes. The oldest ones make room for new ones. */
export class Motes {
  readonly model: InstancedMesh;
  private readonly specks: { at: Vector3; speed: Vector3; size: number; age: number }[] = [];
  private readonly colors: readonly Color[];
  private next = 0;
  private due = 0;

  constructor(
    colors: readonly number[],
    private readonly size: number,
    private readonly life: number,
    glows: boolean,
    private readonly most = 160,
  ) {
    this.colors = colors.map((c) => new Color(c));
    this.model = new InstancedMesh(
      roundPuff,
      glows ? new MeshBasicMaterial() : new MeshStandardMaterial({ flatShading: true }),
      most,
    );
    this.model.frustumCulled = false;
    this.model.setColorAt(0, new Color());
    this.model.count = 0;
  }

  /** Adds `count` around a point. A part of one adds up over several frames. */
  some(count: number, at: Vector3, spread: number, rise: number, out = false): void {
    if (count >= 1) this.due += count;
    else if (Math.random() < count) this.due += 1;
    for (; this.due >= 1; this.due--) {
      const aside = new Vector3().randomDirection();
      const speck = {
        at: at.clone().addScaledVector(aside, spread * (out ? 0.3 : Math.random())),
        speed: new Vector3(0, rise * (0.5 + Math.random()), 0),
        size: 0.6 + 0.8 * Math.random() + (out ? 0.8 : 0),
        age: 0,
      };
      if (out) speck.speed.addScaledVector(aside.setY(0), spread * 2.2);
      this.specks[this.next++ % this.most] = speck;
    }
  }

  update(seconds: number): void {
    this.specks.forEach((speck, i) => {
      speck.age += seconds;
      speck.at.addScaledVector(speck.speed, seconds);
      speck.speed.multiplyScalar(Math.exp(-1.5 * seconds));
      const t = Math.min(1, speck.age / this.life);
      const size = this.size * speck.size * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t));
      this.model.setMatrixAt(
        i,
        matrix.compose(speck.at, upright, new Vector3().setScalar(Math.max(0, size))),
      );
      const place = t * (this.colors.length - 1);
      const from = this.colors[Math.floor(place)] as Color;
      this.model.setColorAt(
        i,
        color.copy(from).lerp(this.colors[Math.ceil(place)] ?? from, place % 1),
      );
    });
    this.model.count = this.specks.length;
    this.model.instanceMatrix.needsUpdate = true;
    if (this.model.instanceColor) this.model.instanceColor.needsUpdate = true;
  }
}

export const clamp01 = (x: number) => MathUtils.clamp(x, 0, 1);
