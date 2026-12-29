import {
  CircleGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from 'three';
import { DustCloud, type Effect } from './effects';
import { type PuffKind, Puffs, Ring, roundPuff } from './puffs';

/** The share of the time in which the foot goes up. Then it waits, and in the last moment it comes down. */
const RISING = 0.5;
const SLAMS = 0.1;

/** How high the foot is, from 0 to 1, some seconds after it began to rise. */
export function footAt(since: number, raisesSeconds: number): number {
  if (since <= 0 || since >= raisesSeconds) return 0;
  const up = MathUtils.smoothstep(since, 0, raisesSeconds * RISING);
  return up * Math.min(1, (raisesSeconds - since) / SLAMS);
}

const disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2);
const edge = new RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2);
const FADES = 0.15;

/** A shadow on the ground that is exactly as large as the stomp will be. */
export class StompShadow implements Effect {
  readonly model = new Group();
  private readonly dark = new MeshBasicMaterial({
    color: 0x2a1408,
    transparent: true,
    depthWrite: false,
  });
  private readonly rim = new MeshBasicMaterial({
    color: 0xffe2b0,
    transparent: true,
    depthWrite: false,
  });
  private readonly spot: Mesh;
  private readonly shareLeft: () => number | null;
  private over = 0;

  /** `shareLeft` is how much of the time until the foot lands is left, from 1 to 0, or null once it has landed or never will. */
  constructor({ x, z }: Vector3, radius: number, shareLeft: () => number | null) {
    this.shareLeft = shareLeft;
    this.spot = new Mesh(disc, this.dark);
    this.model.add(this.spot, new Mesh(edge, this.rim));
    this.model.position.set(x, 0.035, z);
    this.model.scale.set(radius, 1, radius);
    this.update(0);
  }

  update(seconds: number): boolean {
    const left = this.shareLeft();
    if (left === null) this.over += seconds;
    const fades = 1 - Math.min(1, this.over / FADES);
    const share = left === null ? 1 : 1 - left;
    // It spreads to the edge until the foot lands.
    this.spot.scale.setScalar(0.25 + 0.75 * share);
    this.dark.opacity = fades * (0.2 + 0.22 * share);
    this.rim.opacity = fades * 0.85;
    if (this.over < FADES) return true;
    this.dark.dispose();
    this.rim.dispose();
    return false;
  }
}

const PUFFS = 26;
const dust: PuffKind = { shape: roundPuff, colors: [0xe6cfa3, 0xc9a878], size: 0.16, life: 0.8 };

/** What a stomp throws up: rings that run out to its edge, and dust all around. */
export function stompEffects({ x, z }: Vector3, radius: number): Effect[] {
  const flying = new Puffs(dust, PUFFS);
  flying.burst(new Vector3(x, 0.12, z), PUFFS, radius * 1.1, 0.7);
  flying.finish();
  return [
    new DustCloud(new Vector3(x, 0, z), radius),
    new Ring(new Vector3(x, 0.05, z), radius, 0.6, 0xfff2d0),
    new Ring(new Vector3(x, 0.05, z), radius * 0.6, 0.4, 0xffd9a0),
    flying,
  ];
}
