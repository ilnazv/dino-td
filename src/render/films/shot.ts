import type { RoadPoint } from './filmSet';

/** A part of a film without a cut. */
export interface Shot {
  readonly seconds: number;
  /** The villagers in the village stand still in it. */
  readonly still?: boolean;
  /** Shows its first picture after waiting some seconds for the film to start. Without it, nobody moves in that time. */
  wait?(seconds: number): void;
  /** Places everybody and the camera as they are after some seconds of the shot. */
  show(seconds: number): void;
}

/** How much of the time between two moments has passed, from 0 to 1. */
export function part(seconds: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, (seconds - from) / (to - from)));
}

/** The place this share of the way from one to the other. */
export function between(a: RoadPoint, b: RoadPoint, share: number): RoadPoint {
  const [x, y, z] = a.map((from, i) => from + ((b[i] ?? 0) - from) * share);
  return [x ?? 0, y ?? 0, z ?? 0];
}
