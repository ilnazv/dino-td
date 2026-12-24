import {
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { TowerStats } from '../../sim/stats';
import { rand } from '../noise';
import type { TowerModel } from '../tower';
import { createFlame, createHearth, createPot } from './cauldron';
import { colors } from './kit';
import type { TowerLook } from './look';

const { lerp, smoothstep } = MathUtils;

const FLAMES = 4;
const FLAME_REACH = 0.25;

/** Where drops leave the rim, on four sides. */
const SPOUTS = 4;
const SPOUT_REACH = 0.3;
const SPOUT_HEIGHT = 0.76;
/** How far to the side drops fly from their spout, in radians from edge to edge. */
const FAN = 1.7;
const NEAREST = 0.75;

const DROPS = 80;
const DROPS_PER_SECOND = 62;
const DROP_RADIUS = 0.055;
const FLIGHT_SECONDS = 0.55;
/** Seconds on the ground until a drop is gone. */
const LIE_SECONDS = 0.55;
const ARC_HEIGHT = 0.6;
/** How much wider a drop is on the ground than in the air. */
const SPOT_WIDTH = 2.1;
const SPOT_HEIGHT = 0.02;

const BUBBLES = 5;
const BUBBLE_RADIUS = 0.06;
const BUBBLE_SECONDS = 1.2;
/** The surface of the tar, and how far from its middle bubbles rise. */
const SURFACE_HEIGHT = 0.72;
const SURFACE_REACH = 0.19;

const ball = new IcosahedronGeometry(1, 1);
const dropMaterial = new MeshStandardMaterial({ color: colors.tar, flatShading: true });
/** Lighter than the tar, to stand out from it. */
const bubbleMaterial = new MeshStandardMaterial({ color: colors.tarLight, flatShading: true });

const X = new Vector3(1, 0, 0);
const upright = new Quaternion();
const hidden = new Matrix4().makeScale(0, 0, 0);
const matrix = new Matrix4();
const position = new Vector3();
const ahead = new Vector3();
const turn = new Quaternion();
const scale = new Vector3();

/** One drop on its way from the pot to the ground. */
interface Drop {
  readonly from: Vector3;
  readonly to: Vector3;
  readonly radius: number;
  /** Seconds in the air. */
  readonly flight: number;
  age: number;
}

/** A pot of tar over a fire that boils over while a dino is in range, and rains drops all around. */
export class TarSprayer implements TowerModel {
  readonly model = new Group();
  private readonly range: number;
  private readonly pot = new Group();
  private readonly flames = Array.from({ length: FLAMES }, () => createFlame());
  private readonly bubbles = createSwarm(bubbleMaterial, BUBBLES);
  private readonly spray = createSwarm(dropMaterial, DROPS);
  private readonly drops: (Drop | null)[] = Array.from({ length: DROPS }, () => null);
  private clock = 0;
  /** Runs faster while it boils. */
  private bubbling = 0;
  /** How wildly it boils, from 0 to 1. */
  private heat = 0;
  /** Drops that should have left by now but have not, which is less than one. */
  private due = 0;
  private sprayed = 0;

  constructor({ range }: TowerStats) {
    this.range = range;
    this.pot.add(createPot(), this.bubbles);
    this.spray.castShadow = true;
    this.model.add(createHearth(), this.pot, ...this.flames, this.spray);
    this.update(null, 0);
  }

  update(_heading: number | null, seconds: number, inRange = false): void {
    this.clock += seconds;
    const change = 1 - Math.exp(-(inRange ? 9 : 4) * seconds);
    this.heat = lerp(this.heat, inRange ? 1 : 0, change);
    this.bubbling += seconds * (1 + this.heat);
    this.rattle();
    this.flicker();
    this.moveBubbles();
    // Drops in the air still finish their flight when the dino has left.
    if (inRange) this.due += seconds * DROPS_PER_SECOND * this.heat;
    for (; this.due >= 1; this.due--) this.sendDrop();
    this.moveDrops(seconds);
  }

  /** Tar does its work all the time, so there is no single attack to show. */
  fire(): void {}

  private rattle(): void {
    const { clock, heat } = this;
    const height = 1 + 0.015 * Math.sin(clock * 2.4) + 0.035 * heat * Math.sin(clock * 19);
    this.pot.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));
    const tilt = 0.045 * heat * Math.sin(clock * 27);
    this.pot.rotation.set(tilt * Math.sin(clock * 11), 0, tilt * Math.cos(clock * 13));
  }

  private flicker(): void {
    this.flames.forEach((flame, i) => {
      const angle = 0.8 + (i / FLAMES) * 2 * Math.PI;
      const flare = 1 + 0.25 * Math.sin(this.clock * (9 + i * 2.3) + i * 2);
      flame.position.set(Math.cos(angle) * FLAME_REACH, 0.05, Math.sin(angle) * FLAME_REACH);
      flame.scale.y = (0.75 + 0.55 * this.heat) * flare;
      flame.rotation.y = this.clock * (1 + i * 0.4);
    });
  }

  private moveBubbles(): void {
    for (let i = 0; i < BUBBLES; i++) {
      const cycles = this.bubbling / BUBBLE_SECONDS + i / BUBBLES;
      const round = Math.floor(cycles);
      const grown = cycles - round;
      const angle = i * 2.4 + round * 1.9;
      const reach = SURFACE_REACH * (0.25 + 0.75 * rand(i, round, 31));
      position.set(Math.cos(angle) * reach, SURFACE_HEIGHT, Math.sin(angle) * reach);
      // Swells slowly, then pops.
      scale.setScalar(BUBBLE_RADIUS * (grown < 0.88 ? Math.sqrt(grown) : (1 - grown) * 4));
      this.bubbles.setMatrixAt(i, matrix.compose(position, upright, scale));
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }

  private sendDrop(): void {
    const n = this.sprayed++;
    const spout = Math.PI / 4 + ((n % SPOUTS) / SPOUTS) * 2 * Math.PI;
    const angle = spout + (rand(n, 1, 31) - 0.5) * FAN;
    const reach = lerp(NEAREST, this.range, Math.sqrt(rand(n, 2, 31)));
    this.drops[n % DROPS] = {
      from: new Vector3(Math.cos(spout) * SPOUT_REACH, SPOUT_HEIGHT, Math.sin(spout) * SPOUT_REACH),
      to: new Vector3(Math.cos(angle) * reach, SPOT_HEIGHT, Math.sin(angle) * reach),
      radius: DROP_RADIUS * (0.65 + 0.6 * rand(n, 3, 31)),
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
function placeFlying({ from, to, radius, flight, age }: Drop): void {
  const flown = age / flight;
  position.lerpVectors(from, to, flown);
  position.y += ARC_HEIGHT * 4 * flown * (1 - flown);
  ahead.subVectors(to, from);
  ahead.y += ARC_HEIGHT * 4 * (1 - 2 * flown);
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
function createSwarm(material: MeshStandardMaterial, count: number): InstancedMesh {
  const swarm = new InstancedMesh(ball, material, count);
  swarm.raycast = () => {};
  // It moves about, so its size at the start says nothing about whether it is in view.
  swarm.frustumCulled = false;
  for (let i = 0; i < count; i++) swarm.setMatrixAt(i, hidden);
  return swarm;
}

export const tarLook: TowerLook = {
  create: (stats) => new TarSprayer(stats),
  // It has no shots to show.
  launch: () => {},
};
