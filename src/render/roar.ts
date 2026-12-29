import {
  CircleGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { RoarWay } from '../sim/terror';
import type { Terror } from '../sim/types';
import type { Effect } from './effects';
import { type PuffKind, Puffs, roundPuff } from './puffs';

const { clamp, smoothstep } = MathUtils;

/** Seconds in which it turns to the towers, and back to the road at the end. */
const TURNS = 0.5;
/** Seconds in which its mouth opens around the moment of the roar. */
const OPENS = 0.12;
/** Seconds before it goes on at which it closes its mouth. */
const CLOSES = 0.5;

/** How it stands some seconds after it stopped. All go from 0 to 1. */
export interface RoarStance {
  /** How far it has turned to the towers. */
  readonly turned: number;
  /** How deep its breath is, before it roars. */
  readonly breath: number;
  /** How wide it roars. */
  readonly roar: number;
}

export function roarAt(since: number, { standsSeconds, warnsSeconds }: Terror): RoarStance {
  if (since <= 0 || since >= standsSeconds) return { turned: 0, breath: 0, roar: 0 };
  const opens = smoothstep(since, warnsSeconds - OPENS, warnsSeconds + OPENS / 2);
  return {
    turned:
      smoothstep(since, 0, TURNS) * (1 - smoothstep(since, standsSeconds - TURNS, standsSeconds)),
    breath: smoothstep(since, 0.25, warnsSeconds - 2 * OPENS) * (1 - opens),
    roar: opens * (1 - smoothstep(since, standsSeconds - CLOSES, standsSeconds - 0.15)),
  };
}

/** Turns a dino from its heading on the road towards where it roars. Returns how far, for its feet. */
export function turnToRoar(heading: number, to: number, turned: number): number {
  return turned * Math.atan2(Math.sin(to - heading), Math.cos(to - heading));
}

const FADES = 0.2;
const RIM = 0.014;

/** Glowing ground that is exactly where the roar will go. */
export class RoarShadow implements Effect {
  readonly model = new Group();
  private readonly glow = new MeshBasicMaterial({
    color: 0xff5a1a,
    transparent: true,
    depthWrite: false,
  });
  private readonly rim = new MeshBasicMaterial({
    color: 0xffe0a0,
    transparent: true,
    depthWrite: false,
  });
  private readonly spot: Mesh;
  private over = 0;

  /** `shareLeft` is how much of the time until the roar is left, from 1 to 0, or null once it has come or never will. */
  constructor(
    { from, heading }: RoarWay,
    { radius, spreadDegrees }: Terror,
    private readonly shareLeft: () => number | null,
  ) {
    const spread = MathUtils.degToRad(spreadDegrees);
    this.spot = new Mesh(new CircleGeometry(1, 40, -spread / 2, spread), this.glow);
    const arc = new RingGeometry(1 - 2 * RIM, 1, 48, 1, -spread / 2, spread);
    const sides = [-1, 1].map((side) =>
      new PlaneGeometry(1, 2 * RIM).translate(0.5, -side * RIM, 0).rotateZ((side * spread) / 2),
    );
    const flat = new Group().add(
      this.spot,
      ...[arc, ...sides].map((shape) => new Mesh(shape, this.rim)),
    );
    flat.rotation.x = -Math.PI / 2;
    this.model.add(flat);
    this.model.position.set(from.x, 0.035, from.y);
    this.model.rotation.y = -heading;
    this.model.scale.set(radius, 1, radius);
    this.update(0);
  }

  update(seconds: number): boolean {
    const left = this.shareLeft();
    if (left === null) this.over += seconds;
    const fades = 1 - Math.min(1, this.over / FADES);
    const share = left === null ? 1 : 1 - left;
    // It spreads to the edge until he roars.
    this.spot.scale.setScalar(Math.max(0.01, share));
    this.glow.opacity = fades * (0.22 + 0.2 * share);
    this.rim.opacity = fades * 0.9 * Math.min(1, share * 6);
    if (this.over < FADES) return true;
    this.model.traverse((part) => {
      if (part instanceof Mesh) part.geometry.dispose();
    });
    this.glow.dispose();
    this.rim.dispose();
    return false;
  }
}

const WAVES = 5;
/** Seconds from one wave to the next, and that each one lasts. */
const APART = 0.17;
const LIFE = 0.6;
const START = 0.22;
const HIGH = 0.5;
const PUFFS = 22;
const dust: PuffKind = { shape: roundPuff, colors: [0xe9d2ae, 0xb8a48c], size: 0.13, life: 0.8 };

/** Waves of sound that run out over the ground where the roar goes, and dust that it drives along. */
export class RoarWaves implements Effect {
  readonly model = new Group();
  private readonly waves: readonly Mesh<TorusGeometry, MeshBasicMaterial>[];
  private readonly shape: TorusGeometry;
  private readonly flying = new Puffs(dust, PUFFS);
  private readonly radius: number;
  private age = 0;

  constructor({ from, heading }: RoarWay, { radius, spreadDegrees }: Terror) {
    this.radius = radius;
    const spread = MathUtils.degToRad(spreadDegrees);
    this.shape = new TorusGeometry(1, 0.03, 5, 36, spread)
      .rotateZ(-spread / 2)
      .rotateX(-Math.PI / 2);
    this.waves = Array.from({ length: WAVES }, (_, i) => {
      const color = i % 2 ? 0xffc27a : 0xfff0d0;
      return new Mesh(this.shape, new MeshBasicMaterial({ color, transparent: true }));
    });
    const turned = new Group().add(...this.waves);
    turned.position.set(from.x, 0, from.y);
    turned.rotation.y = -heading;
    this.model.add(turned, this.flying.model);
    for (const share of [0.35, 0.65]) {
      const [x, z] = [Math.cos(heading) * radius * share, Math.sin(heading) * radius * share];
      this.flying.burst(new Vector3(from.x + x, 0.12, from.y + z), PUFFS / 2, 1.6, 0.6);
    }
    this.flying.finish();
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    this.waves.forEach((wave, i) => {
      const life = clamp((this.age - i * APART) / LIFE, 0, 1);
      wave.visible = life > 0 && life < 1;
      wave.scale.setScalar(MathUtils.lerp(START, this.radius, life));
      // From his mouth down to the towers.
      wave.position.y = HIGH + 0.9 * (1 - life);
      wave.material.opacity = Math.min(1, 1.7 * (1 - life));
    });
    const flies = this.flying.update(seconds);
    if (this.age < (WAVES - 1) * APART + LIFE || flies) return true;
    this.shape.dispose();
    for (const { material } of this.waves) material.dispose();
    return false;
  }
}
