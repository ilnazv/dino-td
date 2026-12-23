import {
  DodecahedronGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { TowerStats } from '../../sim/stats';
import { addParts, copper, type Part, stone, tar } from '../parts';
import type { TowerModel } from '../tower';
import type { TowerLook } from './look';

const SPOUTS = 4;
/** Where drops leave a spout. */
const SPOUT_REACH = 0.52;
const SPOUT_HEIGHT = 0.42;
const DROPS_PER_SPOUT = 9;
const DROP_RADIUS = 0.055;
/** Seconds in the air, and then on the ground until a drop is gone. */
const FLIGHT_SECONDS = 0.5;
const SPLAT_SECONDS = 0.4;
const CYCLE_SECONDS = FLIGHT_SECONDS + SPLAT_SECONDS;
const ARC_HEIGHT = 0.55;

const BUBBLES = 5;
const BUBBLE_RADIUS = 0.085;
const BUBBLE_SECONDS = 1.3;
/** The surface of the tar, and how far from its middle bubbles rise. */
const SURFACE_HEIGHT = 0.63;
const SURFACE_REACH = 0.17;

/** A copper vat of tar with a spout on every side. It stands still. */
const vat: readonly Part[] = [
  [stone, [0.8, 0.14, 0.8], [0, 0.07, 0]],
  [copper, [0.6, 0.46, 0.6], [0, 0.37, 0]],
  [tar, [0.5, 0.06, 0.5], [0, 0.61, 0]],
  [copper, [0.96, 0.1, 0.12], [0, 0.42, 0]],
  [copper, [0.12, 0.1, 0.96], [0, 0.42, 0]],
  [tar, [1, 0.06, 0.08], [0, 0.42, 0]],
  [tar, [0.08, 0.06, 1], [0, 0.42, 0]],
];

const dropShape = new DodecahedronGeometry(DROP_RADIUS);
const bubbleShape = new DodecahedronGeometry(BUBBLE_RADIUS);
const dropMaterial = new MeshStandardMaterial({ color: 0x2a2430, flatShading: true });
/** Lighter than the tar, to stand out from it. */
const bubbleMaterial = new MeshStandardMaterial({ color: 0x5a4d68, flatShading: true });

interface Drop {
  readonly spout: number;
  /** Seconds since it left the spout. Below 0 it is waiting to leave, and at infinity it rests. */
  age: number;
  /** How many times it has been sprayed, so that it lands somewhere else each time. */
  sprays: number;
}

const matrix = new Matrix4();
const position = new Vector3();
const scale = new Vector3();
const upright = new Quaternion();

/** A vat of bubbling tar that sprays drops all around while a dino is in range. */
export class TarSprayer implements TowerModel {
  readonly model = new Group();
  private readonly range: number;
  private readonly bubbles = createSwarm(bubbleShape, bubbleMaterial, BUBBLES);
  private readonly spray = createSwarm(dropShape, dropMaterial, SPOUTS * DROPS_PER_SPOUT);
  private readonly drops: Drop[] = [];
  private time = 0;

  constructor({ range }: TowerStats) {
    addParts(this.model, vat);
    this.range = range;
    this.model.add(this.bubbles, this.spray);
    for (let i = 0; i < SPOUTS * DROPS_PER_SPOUT; i++) {
      this.drops.push({ spout: i % SPOUTS, age: Number.POSITIVE_INFINITY, sprays: 0 });
    }
    this.update(null, 0);
  }

  update(_heading: number | null, seconds: number, inRange = false): void {
    this.time += seconds;
    this.moveBubbles();
    this.drops.forEach((drop, i) => {
      drop.age += seconds;
      const waiting = drop.age < seconds;
      const done = drop.age >= CYCLE_SECONDS;
      if (inRange && done) {
        // Resting drops leave one after another, and from then on they stay spread out.
        const rested = drop.age === Number.POSITIVE_INFINITY;
        drop.age = rested ? (-i / this.drops.length) * CYCLE_SECONDS : drop.age % CYCLE_SECONDS;
        drop.sprays++;
      } else if (!inRange && (done || waiting)) {
        // Drops in the air still finish their flight.
        drop.age = Number.POSITIVE_INFINITY;
      }
      this.placeDrop(drop, i);
    });
    this.spray.instanceMatrix.needsUpdate = true;
  }

  /** Tar does its work all the time, so there is no single attack to show. */
  fire(): void {}

  private placeDrop({ spout, age, sprays }: Drop, i: number): void {
    if (age < 0 || age >= CYCLE_SECONDS) {
      hide(this.spray, i);
      return;
    }
    const seed = i + sprays * 7;
    const fan = (scatter(seed) - 0.5) * (Math.PI / 2);
    const angle = (spout / SPOUTS) * 2 * Math.PI + fan;
    const landing = MathUtils.lerp(SPOUT_REACH + 0.3, this.range, Math.sqrt(scatter(seed + 0.5)));
    const flown = Math.min(1, age / FLIGHT_SECONDS);
    const from = (spout / SPOUTS) * 2 * Math.PI;
    position.set(
      MathUtils.lerp(Math.cos(from) * SPOUT_REACH, Math.cos(angle) * landing, flown),
      MathUtils.lerp(SPOUT_HEIGHT, 0, flown) + ARC_HEIGHT * 4 * flown * (1 - flown),
      MathUtils.lerp(Math.sin(from) * SPOUT_REACH, Math.sin(angle) * landing, flown),
    );
    if (flown < 1) scale.setScalar(1);
    else splat(scale, (age - FLIGHT_SECONDS) / SPLAT_SECONDS);
    this.spray.setMatrixAt(i, matrix.compose(position, upright, scale));
  }

  private moveBubbles(): void {
    for (let i = 0; i < BUBBLES; i++) {
      const cycles = this.time / BUBBLE_SECONDS + i / BUBBLES;
      const round = Math.floor(cycles);
      const grown = cycles - round;
      const angle = scatter(i + round * 3) * 2 * Math.PI;
      const reach = SURFACE_REACH * (0.3 + 0.7 * scatter(i * 2 + round));
      position.set(Math.cos(angle) * reach, SURFACE_HEIGHT, Math.sin(angle) * reach);
      // Swells slowly, then pops.
      scale.setScalar(Math.max(0.01, grown < 0.9 ? Math.sqrt(grown) : (1 - grown) * 3));
      this.bubbles.setMatrixAt(i, matrix.compose(position, upright, scale));
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
}

/** The size of a drop on the ground: flat, wide and shrinking. `gone` runs from 0 to 1. */
export function splat(size: Vector3, gone: number): void {
  const width = Math.max(0.01, 2.2 * (1 - gone ** 2));
  size.set(width, 0.25, width);
}

/** Spread-out numbers from 0 to 1 that are the same every time. */
function scatter(n: number): number {
  return MathUtils.euclideanModulo(n * 0.618034, 1);
}

function hide(swarm: InstancedMesh, i: number): void {
  swarm.setMatrixAt(i, matrix.makeScale(0, 0, 0));
}

/** Many small things drawn at once. They cannot be clicked, so only the vat selects the tower. */
function createSwarm(
  shape: DodecahedronGeometry,
  material: MeshStandardMaterial,
  count: number,
): InstancedMesh {
  const swarm = new InstancedMesh(shape, material, count);
  swarm.raycast = () => {};
  // It moves about, so its size at the start says nothing about whether it is in view.
  swarm.frustumCulled = false;
  return swarm;
}

export const tarLook: TowerLook = {
  create: (stats) => new TarSprayer(stats),
  // It has no shots to show.
  launch: (_effects, { onLand }) => onLand?.(),
};
