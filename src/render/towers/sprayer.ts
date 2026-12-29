import {
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { rand } from '../noise';
import type { TowerModel } from '../tower';
import { colors } from './kit';
import type { DrawnStats } from './look';
import { type PuddlePlan, Puddles } from './puddles';

const { lerp, smoothstep } = MathUtils;

/** Drops leave on this many sides. */
const SPOUTS = 4;
/** How far to the side drops fly from their spout, in radians from edge to edge. */
const FAN = 1.7;
const NEAREST = 0.75;

const DROPS = 80;
const FLIGHT_SECONDS = 0.55;
/** Seconds on the ground until a drop is gone. */
const LIE_SECONDS = 0.55;
/** How much wider a drop is on the ground than in the air. */
const SPOT_WIDTH = 2.1;
const SPOT_HEIGHT = 0.02;

const BUBBLES = 5;
/** Share of the surface's reach. */
const BUBBLE_RADIUS = 0.32;
const BUBBLE_SECONDS = 1.2;

const ball = new IcosahedronGeometry(1, 1);

/** What a tower sprays. */
export interface Liquid {
  readonly drop: Material;
  /** Lighter, to stand out from it. */
  readonly bubble: Material;
}
export const tar: Liquid = {
  drop: new MeshStandardMaterial({ color: colors.tar, flatShading: true }),
  bubble: new MeshStandardMaterial({ color: colors.tarLight, flatShading: true }),
};

/** What the liquid comes out of. */
export interface SprayRig {
  readonly model: Object3D;
  /** The part that rattles while it boils. */
  readonly body: Object3D;
  /** Where drops leave, on every side. */
  readonly spouts: { readonly height: number; readonly reach: number };
  /** The top of the liquid, and how far from its middle bubbles rise. */
  readonly surface: { readonly height: number; readonly reach: number };
  /** `heat` is how wildly it boils, from 0 to 1. */
  readonly move?: (clock: number, heat: number) => void;
}

export interface SprayPlan {
  readonly rig: () => SprayRig;
  readonly liquid: Liquid;
  readonly dropsPerSecond: number;
  readonly dropRadius: number;
  /** How far drops rise above a straight line. */
  readonly arc: number;
  /** Also lets this many puddles well up. */
  readonly puddles?: PuddlePlan;
  readonly scale?: number;
}

const X = new Vector3(1, 0, 0);
const upright = new Quaternion();
export const hidden = new Matrix4().makeScale(0, 0, 0);
const matrix = new Matrix4();
const position = new Vector3();
const ahead = new Vector3();
const turn = new Quaternion();
const scale = new Vector3();

/** One drop on its way from the pot to the ground. */
interface Drop {
  readonly from: Vector3;
  readonly to: Vector3;
  readonly arc: number;
  readonly radius: number;
  /** Seconds in the air. */
  readonly flight: number;
  age: number;
}

/** A tower that boils over while a dino is in range, and rains drops all around. */
export class Sprayer implements TowerModel {
  readonly model = new Group();
  private readonly plan: SprayPlan;
  private readonly rig: SprayRig;
  private readonly range: number;
  /** The height of the ground, as seen from the tower. */
  private readonly ground: number;
  private readonly bubbles: InstancedMesh;
  private readonly spray: InstancedMesh;
  private readonly puddles: Puddles | null;
  private readonly drops: (Drop | null)[] = Array.from({ length: DROPS }, () => null);
  private clock = 0;
  /** Runs faster while it boils. */
  private bubbling = 0;
  /** How wildly it boils, from 0 to 1. */
  private heat = 0;
  /** Drops that should have left by now but have not, which is less than one. */
  private due = 0;
  private sprayed = 0;

  constructor(plan: SprayPlan, { range, height = 0 }: DrawnStats) {
    const { liquid, puddles, scale = 1 } = plan;
    this.plan = plan;
    this.range = range;
    this.ground = -height;
    this.rig = plan.rig();
    this.rig.model.scale.setScalar(scale);
    this.bubbles = createSwarm(liquid.bubble, BUBBLES);
    this.rig.body.add(this.bubbles);
    this.spray = createSwarm(liquid.drop, DROPS);
    this.spray.castShadow = true;
    this.puddles = puddles ? new Puddles(range, puddles, liquid) : null;
    this.model.add(this.rig.model, this.spray);
    if (this.puddles) {
      this.puddles.model.position.y = this.ground;
      this.model.add(this.puddles.model);
    }
    this.update(null, 0);
  }

  update(_heading: number | null, seconds: number, inRange = false): void {
    this.clock += seconds;
    const change = 1 - Math.exp(-(inRange ? 9 : 4) * seconds);
    this.heat = lerp(this.heat, inRange ? 1 : 0, change);
    this.bubbling += seconds * (1 + this.heat);
    this.rattle();
    this.rig.move?.(this.clock, this.heat);
    this.moveBubbles();
    // Drops in the air still finish their flight when the dino has left.
    if (inRange) this.due += seconds * this.plan.dropsPerSecond * this.heat;
    for (; this.due >= 1; this.due--) this.sendDrop();
    this.moveDrops(seconds);
    this.puddles?.update(this.clock, seconds, inRange);
  }

  /** It does its work all the time, so there is no single attack to show. */
  fire(): void {}

  private rattle(): void {
    const { clock, heat } = this;
    const height = 1 + 0.015 * Math.sin(clock * 2.4) + 0.035 * heat * Math.sin(clock * 19);
    this.rig.body.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));
    const tilt = 0.045 * heat * Math.sin(clock * 27);
    this.rig.body.rotation.set(tilt * Math.sin(clock * 11), 0, tilt * Math.cos(clock * 13));
  }

  private moveBubbles(): void {
    const { height, reach: widest } = this.rig.surface;
    for (let i = 0; i < BUBBLES; i++) {
      const cycles = this.bubbling / BUBBLE_SECONDS + i / BUBBLES;
      const round = Math.floor(cycles);
      const grown = cycles - round;
      const angle = i * 2.4 + round * 1.9;
      const reach = widest * (0.25 + 0.75 * rand(i, round, 31));
      position.set(Math.cos(angle) * reach, height, Math.sin(angle) * reach);
      // Swells slowly, then pops.
      scale.setScalar(BUBBLE_RADIUS * widest * (grown < 0.88 ? Math.sqrt(grown) : (1 - grown) * 4));
      this.bubbles.setMatrixAt(i, matrix.compose(position, upright, scale));
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }

  private sendDrop(): void {
    const { spouts } = this.rig;
    const { arc, dropRadius, scale: size = 1 } = this.plan;
    const n = this.sprayed++;
    const spout = Math.PI / 4 + ((n % SPOUTS) / SPOUTS) * 2 * Math.PI;
    const angle = spout + (rand(n, 1, 31) - 0.5) * FAN;
    const reach = lerp(NEAREST, this.range, Math.sqrt(rand(n, 2, 31)));
    this.drops[n % DROPS] = {
      from: new Vector3(
        Math.cos(spout) * spouts.reach,
        spouts.height,
        Math.sin(spout) * spouts.reach,
      ).multiplyScalar(size),
      to: new Vector3(Math.cos(angle) * reach, this.ground + SPOT_HEIGHT, Math.sin(angle) * reach),
      arc,
      radius: dropRadius * (0.65 + 0.6 * rand(n, 3, 31)),
      flight: FLIGHT_SECONDS * (0.7 + (0.45 * reach) / this.range),
      age: 0,
    };
  }

  private moveDrops(seconds: number): void {
    this.drops.forEach((drop, i) => {
      if (!drop) return;
      drop.age += seconds;
      if (drop.age < drop.flight) placeFlying(drop);
      else if (drop.age < drop.flight + LIE_SECONDS) placeSpot(drop);
      else {
        this.drops[i] = null;
        matrix.copy(hidden);
      }
      this.spray.setMatrixAt(i, matrix);
    });
    this.spray.instanceMatrix.needsUpdate = true;
  }
}

/** Sets `matrix` to a drop in the air, drawn out along its flight where it is fastest. */
function placeFlying({ from, to, arc, radius, flight, age }: Drop): void {
  const flown = age / flight;
  position.lerpVectors(from, to, flown);
  position.y += arc * 4 * flown * (1 - flown);
  ahead.subVectors(to, from);
  ahead.y += arc * 4 * (1 - 2 * flown);
  turn.setFromUnitVectors(X, ahead.normalize());
  const length = 1.15 + 0.7 * Math.abs(1 - 2 * flown);
  matrix.compose(position, turn, scale.set(length, 0.85, 0.85).multiplyScalar(radius));
}

/** Sets `matrix` to a drop that has become a flat spot, which spreads and then dries up. */
function placeSpot({ to, radius, flight, age }: Drop): void {
  const gone = (age - flight) / LIE_SECONDS;
  const width = radius * SPOT_WIDTH * smoothstep(gone, -0.12, 0.12) * Math.sqrt(1 - gone ** 3);
  matrix.compose(to, upright, scale.set(width, Math.min(SPOT_HEIGHT, width), width));
}

/** Many small balls drawn at once. They cannot be clicked, so only the tower itself selects it. */
export function createSwarm(material: Material, count: number): InstancedMesh {
  const swarm = new InstancedMesh(ball, material, count);
  swarm.raycast = () => {};
  // It moves about, so its size at the start says nothing about whether it is in view.
  swarm.frustumCulled = false;
  for (let i = 0; i < count; i++) swarm.setMatrixAt(i, hidden);
  return swarm;
}
