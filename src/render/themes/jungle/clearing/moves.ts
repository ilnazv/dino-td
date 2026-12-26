import { MathUtils } from 'three';
import { PEOPLE_SIZE } from '../../../sizes';
import type { Way } from './jobs';
import type { Spot, Worker } from './worker';

/** Seconds from one blow, scoop or pull of a worker to its next, and when in that time it takes effect. */
export const rhythm: Readonly<Record<Way, { readonly seconds: number; readonly hit: number }>> = {
  chop: { seconds: 0.95, hit: 0.66 },
  mine: { seconds: 1.05, hit: 0.66 },
  scoop: { seconds: 2, hit: 0.68 },
  pull: { seconds: 1.1, hit: 0.45 },
  carry: { seconds: 0.9, hit: 0.6 },
};

/** Radians that one with a full bucket turns away from the water. */
export const TURN = 2.3;

const { clamp, lerp, smoothstep } = MathUtils;

/** Lifts the tool slowly, brings it down fast on something this high, and lets it bounce off a little. */
export function swing(worker: Worker, beat: number, hit: number, height: number): void {
  const lowest = clamp(((height / PEOPLE_SIZE) * 0.6 - 0.42) / 0.6, -0.55, 0.05);
  const up = smoothstep(beat, 0.05, 0.5) * (1 - smoothstep(beat, 0.55, hit));
  const bounce = 0.18 * Math.max(0, Math.sin(((beat - hit) / (1 - hit)) * Math.PI));
  worker.pose({ lift: lerp(lowest, 2.05, up) + bounce, lean: lerp(0.22, -0.16, up) });
}

/** Fills the bucket, turns to its `side`, 1 or -1, and throws the water away. */
export function scoop(worker: Worker, beat: number, water: Spot, side: number): void {
  const dip = smoothstep(beat, 0, 0.2) * (1 - smoothstep(beat, 0.24, 0.42));
  const turned = smoothstep(beat, 0.38, 0.58) * (1 - smoothstep(beat, 0.8, 1));
  const toss = smoothstep(beat, 0.6, 0.7) * (1 - smoothstep(beat, 0.76, 0.92));
  worker.face(water, side * turned * TURN);
  const lift = -0.45 - 0.35 * dip + 0.9 * toss;
  worker.pose({ lift, lean: 0.5 * dip - 0.1 * turned, tip: 1.7 * toss });
}

/** Leans back and tugs. The one in front has the plant, and the other holds on to the first. */
export function pull(worker: Worker, beat: number, isFirst: boolean, time: number): void {
  const effort = tugAt(beat);
  worker.pose({
    lift: isFirst ? -0.25 + 0.2 * effort : -0.1,
    lean: -0.12 - 0.38 * effort,
    look: 0.12 * Math.sin(time * 23) * effort,
  });
}

/** How hard they pull at a moment of the beat, from 0 to 1. */
export function tugAt(beat: number): number {
  return smoothstep(beat, 0.1, 0.45) * (1 - smoothstep(beat, 0.7, 1));
}

/** Bends down for something and lifts it. */
export function pickUp(worker: Worker, beat: number, hit: number): void {
  const down = smoothstep(beat, 0, hit) * (1 - smoothstep(beat, hit, 1));
  worker.pose({ lift: lerp(-0.1, -0.75, down), lean: 0.6 * down });
}

/** Seconds that those who pulled a plant out lie on their backs. */
export const FALL = 1.3;

export function lieOnBack(worker: Worker, age: number): void {
  const down = smoothstep(age, 0, 0.25) * (1 - smoothstep(age, FALL - 0.35, FALL));
  const kick = down * Math.sin(age * 16) * 0.25;
  worker.pose({ lift: 0.9 * down + kick, lean: -1.4 * down, up: 0.13 * down });
}
