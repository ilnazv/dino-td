import { type Group, Vector3 } from 'three';
import type { Vec2 } from '../sim/types';
import type { Effects } from './effects';
import { smooth } from './noise';
import { type PuffKind, Puffs, Ring, roundPuff } from './puffs';

/** Tiles that a dino walks through water between two splashes. */
const SPACING = 0.32;
const SWIM_SPACING = 0.8;
/** How deep it sinks in, in tiles, and how far from the bank the water is that deep. */
const DEPTH = 0.09;
const SLOPE = 0.35;
/** The same for one that dives, for each time it is as big as it was made. Only the fin on its back still shows. */
const DIVE_DEPTH = 0.71;
const DIVE_SLOPE = 0.25;
/** The same for one that swims, whose back stays dry. */
const SWIM_DEPTH = 0.15;
/** Tiles from its middle to where it goes in first, and to where it goes in last, in the same way. */
const HALF_LENGTH = 0.4;
const DROPS = 7;
const DIVE_DROPS = 26;
const drops: PuffKind = {
  shape: roundPuff,
  colors: [0xe6faf6, 0x9fdfe6, 0x6cc6cd],
  size: 0.045,
  life: 0.5,
  gravity: 7,
};

/** Tiles from a spot to the water, negative in it. */
export type FromWater = (spot: Vec2) => number;

/** What a dino does in the water. */
export type Wading = 'wades' | 'dives' | 'swims';

/** Lets one dino wade: it stands lower in the water, and splashes with its steps. Some go under or swim instead. */
export class Wader {
  private readonly does: Wading;
  private readonly scale: number;
  private last = Number.NEGATIVE_INFINITY;
  private wasUnder = false;

  constructor(does: Wading = 'wades', scale = 1) {
    this.does = does;
    this.scale = scale;
  }

  /** Returns how much it dives or swims, from 0 to 1. */
  update(
    dino: Group,
    fromWater: FromWater,
    distance: number,
    size: number,
    effects: Effects,
  ): number {
    const { x, z } = dino.position;
    const edge = fromWater({ x, y: z });
    const deep = smooth(0, -SLOPE, edge);
    if (this.does === 'swims') {
      dino.position.y = -SWIM_DEPTH * deep;
      this.ripple(edge, distance, size, new Vector3(x, 0.02, z), effects);
      return deep;
    }
    const under = this.does === 'dives' ? dive(dino, fromWater, this.scale) : 0;
    if (this.does === 'wades') dino.position.y = -DEPTH * deep;
    const isUnder = under > 0.5;
    const plunges = isUnder !== this.wasUnder;
    this.wasUnder = isUnder;
    if (!plunges && (edge > 0 || distance - this.last < SPACING)) return under;
    this.last = distance;
    const at = new Vector3(x, 0.05, z);
    const wide = plunges ? 0.45 + size : 0.2 + size;
    effects.add(new Ring(at.clone().setY(0.02), wide, plunges ? 0.8 : 0.5, 0xe6faf6));
    // One that swims makes only rings.
    if (isUnder && !plunges) return under;
    const count = plunges ? DIVE_DROPS : DROPS;
    const flying = new Puffs(drops, count);
    flying.burst(at, count, (plunges ? 1.3 : 0.7) + size, (plunges ? 2.2 : 1) + size);
    flying.finish();
    effects.add(flying);
    return under;
  }

  /** Lets it leave rings behind on the water, as ducks do. */
  private ripple(edge: number, distance: number, size: number, at: Vector3, effects: Effects) {
    if (edge > 0 || distance - this.last < SWIM_SPACING) return;
    this.last = distance;
    effects.add(new Ring(at, 0.16 + size, 0.7, 0xe6faf6));
  }
}

/** Lowers a dino into the water, head first, and out of it again. Returns how far it is under, from 0 to 1. */
function dive(dino: Group, fromWater: FromWater, scale: number): number {
  const { position, rotation } = dino;
  return tilt(dino, DIVE_DEPTH * scale, HALF_LENGTH * scale, (ahead) => {
    const x = position.x + ahead * Math.cos(rotation.y);
    const y = position.z - ahead * Math.sin(rotation.y);
    return smooth(0.05, -DIVE_SLOPE, fromWater({ x, y }));
  });
}

/**
 * Lowers a dino by up to `depth`, tilted to go in head first. `deepAt` says how far in it is some tiles ahead of its
 * middle, from 0 to 1, and `half` how many tiles its ends are from there. Returns how far all of it is in.
 */
export function tilt(
  { position, rotation }: Group,
  depth: number,
  half: number,
  deepAt: (ahead: number) => number,
): number {
  const [front, rear] = [deepAt(half), deepAt(-half)];
  const under = (front + rear) / 2;
  position.y = -depth * under;
  rotation.z = Math.atan((depth * (rear - front)) / (2 * half)) * 0.6;
  return under;
}
