import {
  CircleGeometry,
  DodecahedronGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import type { Vec2 } from '../sim/types';
import type { Effect } from './effects';

const STONE_RADIUS = 0.17;
/** How far a stone rises above a straight line. */
const ARC_HEIGHT = 1.3;
/** Radians per second. */
const TUMBLE_SPEED = 11;

const stoneShape = new DodecahedronGeometry(STONE_RADIUS);
const stoneMaterial = new MeshStandardMaterial({ color: 0x77776c, flatShading: true });
const up = new Vector3(0, 1, 0);

export function createStone(): Mesh {
  const stone = new Mesh(stoneShape, stoneMaterial);
  stone.castShadow = true;
  return stone;
}

export interface StoneThrow {
  /** Where the stone leaves the catapult. */
  readonly start: Vector3;
  readonly to: Vec2;
  /** Seconds until it leaves the catapult. */
  readonly delay: number;
  /** Seconds in the air after that. */
  readonly duration: number;
  /** Called with the point on the ground that it hit. */
  readonly onHit: (at: Vector3) => void;
}

/** A stone tumbling through the air. */
export class StoneFlight implements Effect {
  readonly model = createStone();
  private readonly plan: StoneThrow;
  private readonly end: Vector3;
  private readonly axis: Vector3;
  private age = 0;

  constructor(plan: StoneThrow) {
    this.plan = plan;
    this.end = new Vector3(plan.to.x, STONE_RADIUS, plan.to.y);
    // Across the direction of flight, so that it rolls forwards.
    this.axis = up.clone().cross(this.end.clone().sub(plan.start)).normalize();
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { start, delay, duration, onHit } = this.plan;
    const flying = this.age - delay;
    this.model.visible = flying >= 0;
    const progress = MathUtils.clamp(flying / duration, 0, 1);
    this.model.position.lerpVectors(start, this.end, progress);
    this.model.position.y += ARC_HEIGHT * 4 * progress * (1 - progress);
    this.model.quaternion.setFromAxisAngle(this.axis, Math.max(0, flying) * TUMBLE_SPEED);
    if (progress < 1) return true;
    onHit(this.end.clone().setY(0));
    return false;
  }
}

const DUST_SECONDS = 0.6;
/** How long the dust takes to spread over the area that was hit. */
const SPREAD_SECONDS = 0.12;
const PUFFS = 11;
const PUFF_RADIUS = 0.24;
const MARK_OPACITY = 0.55;
const puffShape = new DodecahedronGeometry(PUFF_RADIUS);
const puffMaterial = new MeshStandardMaterial({ color: 0xe6cfa3, flatShading: true });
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
