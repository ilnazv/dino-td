import { MathUtils } from 'three';
import type { ThrowMove, ThrowPose } from './rig';

const { smoothstep: smooth, lerp } = MathUtils;
const { sin, exp, PI } = Math;
/** Swings that die out. */
const ring = (time: number, speed: number, fade: number) =>
  Number.isFinite(time) && time > 0 ? sin(time * speed) * exp(-time * fade) : 0;
/** Overshoots a little before it settles at 1. */
const back = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const rest: ThrowPose = { draw: 1, loaded: 1, lean: 0, hop: 0, kick: 0, twist: 0, squash: 1 };

/** When spears leave: at once, though the arm still needs a moment to get there. */
export const SPEAR_RELEASE = 0.05;
/** The spear thrower fires twice a second, so all of this fits in 0.5 seconds. */
export const spearMoves: readonly ThrowMove[] = [
  {
    name: 'Quick snap',
    note: 'A short, sharp throw. The body stays calm and the next spear is up early. Tidy when many towers fire.',
    pose: (t, clock) => ({
      ...rest,
      draw: t < 0.15 ? 1 - 1.12 * smooth(t, 0, 0.06) : lerp(-0.12, 1, smooth(t, 0.15, 0.4)),
      loaded: smooth(t, 0.2, 0.36),
      lean: 0.12 * (smooth(t, 0, 0.06) - smooth(t, 0.12, 0.35)),
      squash: 1 + 0.012 * sin(clock * 3),
    }),
  },
  {
    name: 'Full-body throw',
    note: 'Leans back, hops and throws its whole weight behind the spear, then rocks back upright.',
    pose: (t, clock) => {
      const wind = t < 0.3 ? 0 : smooth(t, 0.3, 0.46);
      const thrown = smooth(t, 0, 0.07) - smooth(t, 0.16, 0.38);
      return {
        ...rest,
        draw: t < 0.14 ? 1.1 - 1.35 * smooth(t, 0, 0.07) : lerp(-0.25, 1.1, smooth(t, 0.14, 0.44)),
        loaded: back(smooth(t, 0.2, 0.38)),
        lean: 0.46 * thrown - 0.14 * wind,
        hop: 0.11 * sin(PI * MathUtils.clamp(t / 0.2, 0, 1)),
        kick: -0.09 * thrown,
        squash: 1 - 0.12 * ring(t - 0.2, 26, 13) + 0.02 * sin(clock * 3),
      };
    },
  },
  {
    name: 'Twirl',
    note: 'Whirls once around itself after each throw and comes back armed. The most playful, and the busiest.',
    pose: (t, clock) => {
      const turn = smooth(t, 0.09, 0.4);
      return {
        ...rest,
        draw: t < 0.12 ? 1 - 1.15 * smooth(t, 0, 0.06) : lerp(-0.15, 1, smooth(t, 0.22, 0.43)),
        loaded: smooth(t, 0.26, 0.4),
        lean: 0.2 * (smooth(t, 0, 0.06) - smooth(t, 0.1, 0.22)),
        twist: turn === 1 ? 0 : -2 * PI * turn,
        hop: 0.08 * sin(PI * turn),
        squash: 1 + 0.015 * sin(clock * 3),
      };
    },
  },
];

export const STONE_RELEASE = 0.1;
/** Speeds up until it lets go. */
const swing = (t: number, over: number) => 1 - (1 + over) * Math.min(1, t / STONE_RELEASE) ** 2;
/** The next stone drops into place and bounces. */
const drop = (t: number, from: number) =>
  t < STONE_RELEASE
    ? 1
    : t < from
      ? 0
      : MathUtils.clamp(back(smooth(t, from, from + 0.25)), 0, 1.2);

/** The catapult fires every 2 seconds. */
export const catapultMoves: readonly ThrowMove[] = [
  {
    name: 'Whip and shudder',
    note: 'The arm slams against its stop and shivers, then is wound back smoothly. The frame stays put.',
    pose: (t) => ({
      ...rest,
      draw:
        t < STONE_RELEASE ? swing(t, 0) : lerp(0.13 * ring(t - 0.1, 40, 6), 1, smooth(t, 0.7, 1.5)),
      loaded: drop(t, 1.5),
      lean: 0.05 * ring(t - 0.08, 34, 7),
    }),
  },
  {
    name: 'Heavy buck',
    note: 'Kicks like a mule: the whole machine jumps, slides back and rocks until it has settled. Feels strongest.',
    pose: (t) => ({
      ...rest,
      draw:
        t < STONE_RELEASE
          ? swing(t, 0)
          : lerp(0.08 * ring(t - 0.1, 30, 5), 1, smooth(t, 0.85, 1.55)),
      loaded: drop(t, 1.55),
      lean: 0.3 * ring(t - 0.05, 12, 4.2),
      hop: 0.17 * sin(PI * MathUtils.clamp((t - 0.07) / 0.3, 0, 1)),
      kick: 0.14 * (smooth(t, 0.06, 0.24) - smooth(t, 0.9, 1.5)),
      squash: 1 - 0.13 * ring(t - 0.37, 20, 8),
    }),
  },
  {
    name: 'Ratchet',
    note: 'Wound back in five hard clicks, with a jolt for each, then trembles with tension before it fires.',
    pose: (t, clock) => {
      const clicks = MathUtils.clamp((t - 0.45) / 0.2, 0, 5);
      const click = Math.floor(clicks);
      const wound = click >= 5 ? 1 : (click + smooth(clicks - click, 0, 0.4)) / 5;
      const jolt = clicks > 0 && clicks < 5 ? ring((clicks - click) * 0.2, 45, 16) : 0;
      const tense = 0.012 * sin(clock * 55) * smooth(t, 1.6, 1.8) * (t < 6 ? 1 : 0.3);
      return {
        ...rest,
        draw: t < STONE_RELEASE ? swing(t, 0) : wound + tense + 0.09 * ring(t - 0.1, 40, 10),
        loaded: drop(t, 1.45),
        lean: -0.06 * jolt + 0.09 * ring(t - 0.06, 22, 6),
        squash: 1 - 0.05 * jolt,
      };
    },
  },
];

/** How a tar sprayer moves. `power` goes from 0 to 1 when a dino comes in range. */
export interface TarPose {
  /** Its height, where 1 is normal. */
  readonly squash: number;
  /** Radians around. */
  readonly spin: number;
  /** Radians of wobble. */
  readonly tilt: number;
  /** How much comes out right now. */
  readonly flow: number;
  /** From 0 to 1, for bellows and the like. */
  readonly pump: number;
}
export interface TarMove {
  readonly name: string;
  readonly note: string;
  /** `turned` grows only while it sprays. */
  readonly pose: (clock: number, power: number, turned: number) => TarPose;
}
export const tarMoves: readonly TarMove[] = [
  {
    name: 'Rolling boil',
    note: 'Simmers while idle, then rattles and boils over as long as a dino is near. The spray never stops.',
    pose: (clock, power) => ({
      squash: 1 + 0.015 * sin(clock * 2.4) + 0.035 * power * sin(clock * 19),
      spin: 0,
      tilt: 0.045 * power * sin(clock * 27),
      flow: power,
      pump: 0.5 + 0.5 * sin(clock * (2 + 6 * power)),
    }),
  },
  {
    name: 'Big gulp',
    note: 'Squats, swells and spits everything out at once, about once a second. The spray comes in bursts.',
    pose: (clock, power) => {
      const beat = (clock / 0.95) % 1;
      const squat = smooth(beat, 0, 0.42) - smooth(beat, 0.42, 0.52);
      const burst = smooth(beat, 0.42, 0.5) - smooth(beat, 0.62, 0.9);
      return {
        squash: 1 + power * (-0.24 * squat + 0.24 * burst) + 0.015 * sin(clock * 2.4),
        spin: 0,
        tilt: 0,
        flow: power * (beat > 0.44 && beat < 0.68 ? 3.4 : 0),
        pump: power * squat,
      };
    },
  },
  {
    name: 'Sprinkler',
    note: 'Winds up and spins like a garden sprinkler, so that the spray draws spirals.',
    pose: (clock, power, turned) => ({
      squash: 1 + 0.015 * sin(clock * 2.4),
      spin: turned * 3.4,
      tilt: 0.05 * power,
      flow: power,
      pump: 0.5 + 0.5 * sin(clock * (2 + 5 * power)),
    }),
  },
];
