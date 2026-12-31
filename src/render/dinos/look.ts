import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  type Mesh,
} from 'three';
import type { FoldingWings } from '../nightwing';
import { type Defeat, topple } from './defeats';
import { scurry, type Walk } from './walks';

/** Everything about how one kind of dino is drawn, and the pieces that several of them share. */
export type Triple = readonly [number, number, number];

/** A part that turns around a point, such as a head around the end of its neck. */
export interface Joint {
  /** In the coordinates of the whole dino, which faces +x and stands on y = 0, or flies above it. */
  readonly pivot: Triple;
  /** Coloured, and placed around the pivot. */
  readonly shape: BufferGeometry;
}

/** A leg that bends at the hip, the knee and the ankle. */
export interface Leg {
  readonly hip: Triple;
  /** The lengths of its upper and lower half. */
  readonly thigh: number;
  readonly shin: number;
  /** 1 if the knee bends forwards, -1 if backwards. */
  readonly knee: 1 | -1;
  /** Where the ankle is, seen from the tip of the toes when the foot is flat: along x, and up. */
  readonly ankle: readonly [number, number];
  /** How far in front of the hip the tip of the toes is when it stands. */
  readonly stand: number;
  /** The halves hang down from their upper end. The foot starts at the ankle. */
  readonly shapes: {
    readonly thigh: BufferGeometry;
    readonly shin: BufferGeometry;
    readonly foot: BufferGeometry;
  };
}

/** A wing that bends at the shoulder and at the wrist. */
export interface Wing {
  readonly arm: Joint;
  readonly hand: Joint;
}

export interface Build {
  readonly body: BufferGeometry;
  /** The height the body turns around. */
  readonly middle: number;
  readonly neck: Joint;
  readonly head: Joint;
  /** Makes the head larger than it was shaped. */
  readonly headScale?: number;
  readonly jaw: Joint;
  /** From the body to the tip. */
  readonly tail: readonly Joint[];
  /** Left and right. */
  readonly arms?: readonly Joint[];
  readonly legs: readonly Leg[];
  /** On its body, those that fall off first come first. Each one stands for a hit that it blocks. */
  readonly plates?: readonly Joint[];
  /** Left and right, for one that flies. */
  readonly wings?: readonly Wing[];
  /** For one that walks on its wings and stretches their skin in flight. */
  readonly foldingWings?: (
    model: Group,
    body: Group,
    mesh: (shape: BufferGeometry) => Mesh,
  ) => FoldingWings;
  /** Where its feet hold what it carries, in the coordinates of the whole dino. */
  readonly grip?: Triple;
  /** On its body, for a kind that steals. It hangs from its pivot and gets bigger with what is in it. */
  readonly bag?: Joint;
}

/** A kind of thing in the village. */
export type Favorite = 'food' | 'posts' | 'homes';

/** One way to draw a kind of dino. */
export interface DinoLook {
  /** Themes use it to choose this look. */
  readonly name: string;
  readonly scale: number;
  /** Called once, when the first dino with this look appears. */
  readonly build: () => Build;
  /** What comes out from under its crust once it has less than this share of its health. It has the same joints, and glows. */
  readonly under?: { readonly health: number; readonly build: () => Build };
  readonly walk: Walk;
  /** How it runs when it charges, if it is a kind that does. */
  readonly charge?: Walk;
  /** How it stands when it honks, aims to spit, or was dug out of its tunnel or breathe ice, if it is a kind that does. */
  readonly honk?: Walk;
  /** How it stands when it draws breath to roar at towers, and when it roars, if it is a kind that does. */
  readonly breath?: Walk;
  readonly roar?: Walk;
  /** How it stands when it snaps at another dino, and when it swallows it, if it is a kind that does. */
  readonly lunge?: Walk;
  readonly gulp?: Walk;
  /** How it stands when it swings its tail at a tower, if it is a kind that does. */
  readonly swing?: Walk;
  /** How it stands when it lifts a foot to stamp, which of its legs that is, and how far up it goes, if it is a kind that does. */
  readonly stomp?: { readonly stance: Walk; readonly leg: number; readonly up: number };
  /** How it stands when it drags its claws through the ground, if it is a kind that does. */
  readonly rake?: Walk;
  /** How it stands with its head down at its food, if it is a kind that eats bones. */
  readonly eat?: Walk;
  /** How it swims, on the water or under it, or digs, if it is a kind that does. */
  readonly swim?: Walk;
  /** How it crouches when it lays eggs, if it is a kind that does. */
  readonly lay?: Walk;
  /** Colours of the splinters that fly off its shield, if it is a kind that has one. */
  readonly shield?: readonly number[];
  /** Different ways to go down. Which one a dino gets depends on its number in the game. */
  readonly defeats: readonly [Defeat, ...Defeat[]];
  /** Half its thickness when it lies on its side, in tiles before scaling. */
  readonly halfWidth: number;
  /** Its width, and its height above the ground. */
  readonly healthBar: { readonly width: number; readonly above: number };
  readonly raid: {
    /** What it picks its one thing to attack from when it gets through to the village, while any is left. */
    readonly favorite: Favorite;
    /** Whether it takes away what it can carry. */
    readonly carriesOff: boolean;
  };
}

/** The first is what a theme gets that does not choose. */
export type DinoLooks = readonly [DinoLook, ...DinoLook[]];

/** A box's colour, size and centre. */
export type Box = readonly [number, Triple, Triple];

/** Joins boxes into one coloured shape around a pivot. */
export function boxes(parts: readonly Box[], [px, py, pz]: Triple = [0, 0, 0]): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  for (const [color, size, [x, y, z]] of parts) {
    const box = new BoxGeometry(...size).translate(x - px, y - py, z - pz).toNonIndexed();
    positions.push(...box.getAttribute('position').array);
    const { r, g, b } = new Color(color);
    for (let i = 0; i < 36; i++) colors.push(r, g, b);
  }
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

export function boxJoint(pivot: Triple, ...parts: readonly Box[]): Joint {
  return { pivot, shape: boxes(parts, pivot) };
}

/** Stands on two legs, with a long neck. */
export function twoLegged(skin: number, dark: number): Build {
  const leg = (z: number): Leg => ({
    hip: [-0.02, 0.52, z],
    thigh: 0.26,
    shin: 0.27,
    knee: 1,
    ankle: [-0.13, 0.17],
    stand: 0.1,
    shapes: {
      thigh: boxes([[dark, [0.15, 0.32, 0.1], [0, -0.12, 0]]]),
      shin: boxes([[dark, [0.09, 0.31, 0.08], [0, -0.135, 0]]]),
      foot: boxes([
        [dark, [0.07, 0.2, 0.07], [0, -0.07, 0]],
        [dark, [0.17, 0.05, 0.1], [0.045, -0.145, 0]],
      ]),
    },
  });
  return {
    body: boxes([[skin, [0.5, 0.28, 0.26], [0, 0.54, 0]]]),
    middle: 0.52,
    neck: boxJoint([0.2, 0.62, 0], [skin, [0.14, 0.36, 0.16], [0.26, 0.74, 0]]),
    head: boxJoint([0.27, 0.9, 0], [skin, [0.32, 0.13, 0.2], [0.38, 0.98, 0]]),
    jaw: boxJoint([0.26, 0.9, 0], [dark, [0.27, 0.05, 0.17], [0.38, 0.89, 0]]),
    tail: [
      boxJoint([-0.22, 0.6, 0], [dark, [0.22, 0.14, 0.14], [-0.31, 0.6, 0]]),
      boxJoint([-0.4, 0.6, 0], [dark, [0.2, 0.11, 0.11], [-0.48, 0.6, 0]]),
      boxJoint([-0.56, 0.6, 0], [dark, [0.2, 0.08, 0.08], [-0.64, 0.6, 0]]),
    ],
    legs: [leg(0.1), leg(-0.1)],
  };
}

/** A grey box dino, for one that has no look of its own yet. */
export const placeholderDino: DinoLook = {
  name: 'Placeholder',
  scale: 1,
  build: () => twoLegged(0x9d9d9d, 0x5f5f5f),
  walk: scurry,
  defeats: [topple(0.4)],
  halfWidth: 0.14,
  healthBar: { width: 0.75, above: 1.25 },
  raid: { favorite: 'posts', carriesOff: false },
};
