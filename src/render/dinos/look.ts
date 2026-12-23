/** Everything about how one kind of dino is drawn, and the pieces that several of them share. */
export type Triple = readonly [number, number, number];
/** Which of the look's two colours to use, then the box's size and centre. */
export type Part = readonly ['skin' | 'dark', Triple, Triple];

/** Parts that turn together around a point, such as a head around the base of its neck. */
export interface Limb {
  readonly pivot: Triple;
  readonly parts: readonly Part[];
}

export interface Leg extends Limb {
  /** When in the walk cycle its foot lands, from 0 to 1. */
  readonly lands: number;
}

/** How a kind of dino walks. Angles are in radians, and lengths are before scaling. */
export interface Gait {
  /** Furthest a leg swings from upright. */
  readonly swing: number;
  /** Share of the cycle a foot spends on the ground. */
  readonly planted: number;
  /** How high a foot is lifted. */
  readonly lift: number;
  readonly bob: number;
  readonly roll: number;
  readonly nod: number;
  readonly tailSway: number;
}

export interface Build {
  readonly body: readonly Part[];
  readonly head: Limb;
  readonly tail: Limb;
  readonly legs: readonly Leg[];
  readonly gait: Gait;
}

/** A kind of thing in the village. */
export type Favorite = 'baskets' | 'wall' | 'huts';

export interface DinoLook {
  readonly skin: number;
  readonly dark: number;
  readonly scale: number;
  readonly build: Build;
  readonly fall: {
    /** Seconds until it is down. */
    readonly tip: number;
    /** Half its thickness when it lies on its side, in tiles before scaling. */
    readonly halfWidth: number;
  };
  /** Its width, and its height above the ground. */
  readonly healthBar: { readonly width: number; readonly above: number };
  readonly raid: {
    /** What it attacks first when it gets through to the village. */
    readonly favorite: Favorite;
    /** Whether it takes away what it can carry. */
    readonly carriesOff: boolean;
  };
}

/** A leg whose top is inside the body, so that no gap opens when it swings. */
export function createLeg(x: number, z: number, length: number, width: number, lands: number): Leg {
  const hip = 0.4;
  return { pivot: [x, hip, z], parts: [['dark', [length, hip, width], [x, hip / 2, z]]], lands };
}

/** Runs, with a moment in the air between steps. */
export const twoLegged: Build = {
  body: [['skin', [0.5, 0.28, 0.26], [0, 0.42, 0]]],
  head: {
    pivot: [0.2, 0.5, 0],
    parts: [
      ['skin', [0.14, 0.34, 0.16], [0.26, 0.64, 0]],
      ['skin', [0.32, 0.18, 0.2], [0.38, 0.84, 0]],
    ],
  },
  tail: { pivot: [-0.21, 0.48, 0], parts: [['dark', [0.42, 0.12, 0.12], [-0.42, 0.48, 0]]] },
  legs: [createLeg(0, 0.1, 0.12, 0.1, 0), createLeg(0, -0.1, 0.12, 0.1, 0.5)],
  gait: { swing: 0.6, planted: 0.4, lift: 0.08, bob: 0.04, roll: 0.04, nod: 0.08, tailSway: 0.3 },
};
