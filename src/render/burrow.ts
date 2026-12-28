import type { Group } from 'three';
import type { Tunnel } from '../sim/dig';
import type { Effects } from './effects';
import { flyingEarth, type LooseEarth } from './looseEarth';
import { smooth } from './noise';
import { Puffs } from './puffs';
import { tilt } from './wade';

/** How deep it goes, for each time it is as big as it was made, and in how many tiles. */
const [DEPTH, SLOPE] = [1.25, 0.55];
/** Tiles from its middle to its snout, in the same way. */
const HALF_LENGTH = 0.45;
/** Seconds in which it comes up when its tunnel is brought down. */
const POPS_UP = 0.14;
/** Tiles between two clods of its ridge, and their size. */
const [SPACING, CLOD] = [0.12, 0.2];
const [DIG_CLODS, FALL_CLODS] = [7, 16];

/** Lets one dino dig in at soft ground, push up a ridge above it, and come up again. */
export class Burrower {
  private readonly tunnels: readonly Tunnel[];
  private readonly scale: number;
  /** How far it is let down, which is less than 1 only while its tunnel comes down. */
  private lets = 1;
  private under = 0;
  private last = Number.NEGATIVE_INFINITY;

  constructor(tunnels: readonly Tunnel[], scale: number) {
    this.tunnels = tunnels;
    this.scale = scale;
  }

  /** `isBelow` is what the rules say. Returns how far it is below, from 0 to 1. */
  update(
    dino: Group,
    distance: number,
    isBelow: boolean,
    seconds: number,
    earth: LooseEarth,
    effects: Effects,
  ): number {
    const tunnel = this.tunnels.find(({ starts, ends }) => distance > starts && distance < ends);
    const change = seconds / POPS_UP;
    this.lets = !tunnel ? 1 : Math.min(1, Math.max(0, this.lets + (isBelow ? change : -change)));
    const deepAt = ({ starts, ends }: Tunnel, at: number) =>
      smooth(0, SLOPE, Math.min(at - starts, ends - at)) * this.lets;
    const { scale } = this;
    // Elsewhere it may stand in water.
    const under = tunnel
      ? tilt(dino, DEPTH * scale, HALF_LENGTH * scale, (ahead) => deepAt(tunnel, distance + ahead))
      : 0;
    dino.visible = under < 0.97;
    const [was, is] = [this.under > 0.5, under > 0.5];
    if (was !== is) this.throwUp(dino, tunnel && !isBelow ? FALL_CLODS : DIG_CLODS, effects);
    this.under = under;
    if (under > 0.4 && Math.abs(distance - this.last) >= SPACING) {
      this.last = distance;
      earth.push(dino.position, CLOD * Math.sqrt(this.scale));
    }
    return under;
  }

  private throwUp({ position }: Group, count: number, effects: Effects): void {
    const flying = new Puffs(flyingEarth, count);
    flying.burst(position.clone().setY(0.08), count, 0.9, count === FALL_CLODS ? 3 : 1.9);
    flying.finish();
    effects.add(flying);
  }
}
