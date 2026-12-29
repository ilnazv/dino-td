import { IcosahedronGeometry } from 'three';
import { nosedive, spinDown } from './defeats';
import type { Build, DinoLook, DinoLooks, Joint, Triple, Wing } from './look';
import { Sculpt, Tube, v } from './sculpt';
import { both, eye, MOUTH, shaded } from './theropod';
import { flap } from './walks';

/** How high its middle is above the ground, before scaling. Everything below is measured from there. */
const HIGH = 1.3;
const NECK: Triple = [0.24, 0.07, 0];
const HEAD: Triple = [0.42, 0.25, 0];
const JAW: Triple = [0.52, 0.238, 0];
const HIP: Triple = [-0.24, -0.02, 0];
/** Where its left wing bends, at the shoulder and the wrist. */
const SHOULDER: Triple = [0, 0.05, 0.05];
const WRIST: Triple = [0.24, 0.05, 0.55];

interface Colors {
  readonly skin: Readonly<Record<'back' | 'side' | 'belly', number>>;
  /** The skin of its wings, from the arm to the rear edge. */
  readonly membrane: readonly [number, number, number];
  readonly stripes: number;
  readonly beak: number;
  readonly beakTip: number;
  /** Its crest, and its claws. */
  readonly crest: number;
  readonly crestTip: number;
  readonly clawTip: number;
  /** Fur around its neck and at its feet, if it has any. */
  readonly fur?: number;
}
/** Rust red like the cliffs, with a blue and red crest. */
const cliffs: Colors = {
  skin: { back: 0x9c4a2c, side: 0xc9743e, belly: 0xffe6bd },
  membrane: [0xc9743e, 0xe09a52, 0xf6cf86],
  stripes: 0x6e3220,
  beak: 0xf0c050,
  beakTip: 0x5c3a2a,
  crest: 0x2f9fa8,
  crestTip: 0xd43a2a,
  clawTip: 0x1f5f68,
};
/** Dark blue above, so that it stands out against the snow, with wings like thin ice. */
const snow: Colors = {
  skin: { back: 0x2c4a78, side: 0x4f7db0, belly: 0xf4f9ff },
  membrane: [0x3a68a0, 0x6fa6d4, 0xcfe8f8],
  stripes: 0x1e3358,
  beak: 0xf29a3e,
  beakTip: 0x3a3650,
  crest: 0x7fd0ee,
  crestTip: 0xf0603a,
  clawTip: 0x2c4a78,
  fur: 0xf4f9ff,
};

/** A place on a wing: forwards, and out from its joint. */
type Spot = readonly [x: number, z: number];
interface Edges {
  readonly front: readonly Spot[];
  readonly rear: readonly Spot[];
}
const inner: Edges = {
  front: [
    [0.12, 0.02],
    [0.2, 0.25],
    [0.24, 0.5],
  ],
  rear: [
    [-0.34, 0],
    [-0.3, 0.25],
    [-0.2, 0.5],
  ],
};
const outer: Edges = {
  front: [
    [0, 0],
    [-0.06, 0.35],
    [-0.2, 0.68],
    [-0.42, 0.98],
  ],
  rear: [
    [-0.44, 0],
    [-0.4, 0.3],
    [-0.42, 0.62],
    [-0.46, 0.98],
  ],
};

/** Skin that is stretched between the edges of a part of a wing. It can be seen from both sides. */
function stretch(
  to: Sculpt,
  side: number,
  { front, rear }: Edges,
  membrane: Colors['membrane'],
): void {
  const at = (i: number, share: number) => {
    const [[x, z], [endX, endZ]] = [front[i] ?? [0, 0], rear[i] ?? [0, 0]];
    const sag = -0.03 * Math.sin(Math.PI * share);
    return v(x + (endX - x) * share, sag, side * (z + (endZ - z) * share));
  };
  for (let i = 0; i + 1 < front.length; i++) {
    membrane.forEach((color, k) => {
      const [from, until] = [k / membrane.length, (k + 1) / membrane.length];
      for (const face of [1, -1]) {
        const out = v(0, face, 0);
        const [a, b, c, d] = [at(i, from), at(i + 1, from), at(i, until), at(i + 1, until)];
        for (const corner of [a, b, c, d]) corner.y += 0.006 * face;
        to.tri(a, b, c, color, out).tri(b, c, d, color, out);
      }
    });
  }
}

function wing(side: number, { skin, membrane, crest }: Colors): Wing {
  const [arm, hand] = [new Sculpt(), new Sculpt()];
  const bone = (to: Sculpt, from: Spot, until: Spot, width: number) => {
    const [a, b] = [from, until].map(([x, z]) => v(x, 0.01, side * z)) as [typeof up, typeof up];
    to.leaf(a, b, up, width, skin.side, skin.side, 1, 0.5);
  };
  const up = v(0, 1, 0);
  stretch(arm, side, inner, membrane);
  bone(arm, [0.12, 0], [0.24, 0.5], 0.055);
  stretch(hand, side, outer, membrane);
  bone(hand, [0, 0], [-0.2, 0.68], 0.045);
  bone(hand, [-0.19, 0.66], [-0.44, 0.99], 0.03);
  for (const apart of [0, 0.04, 0.08]) {
    const tip = v(0.1, -0.02, side * (apart + 0.02));
    hand.spike(v(0, 0.01, side * apart), tip, 0.025, crest, skin.belly, 4);
  }
  const joint = ([x, y, z]: Triple, to: Sculpt): Joint => ({
    pivot: [x, HIGH + y, side * z],
    shape: to.build(),
  });
  return { arm: joint(SHOULDER, arm), hand: joint(WRIST, hand) };
}

/** With a long crest, and feet that can hold a load. */
function flyer(colors: Colors): Build {
  const { skin, membrane, stripes, beak, beakTip, crest, crestTip, clawTip, fur } = colors;
  const joint = ([x, y, z]: Triple, to: Sculpt): Joint => ({
    pivot: [x, HIGH + y, z],
    shape: to.build([x, y, z]),
  });
  const paint = shaded(skin);

  const body = new Sculpt();
  const trunk = new Tube([
    [-0.34, 0, 0.04, 0.04],
    [-0.2, 0.01, 0.1, 0.09],
    [0.02, 0.02, 0.14, 0.13],
    [0.2, 0.05, 0.11, 0.1],
    [0.28, 0.08, 0.07, 0.07],
  ]);
  trunk.skin(body, paint, { steps: 8, sides: 9 });
  body.leaf(v(-0.3, 0.02, 0), v(-0.5, 0.05, 0), v(0, 0, 1), 0.08, skin.back, membrane[1], 0.3);
  for (const t of [0.3, 0.45, 0.6]) trunk.stripe(body, t, 0.05, 1.3, stripes);

  // They hang down, and hold on to what it carries.
  const legs = new Sculpt();
  for (const side of both) {
    const ankle = v(-0.16, -0.2, side * 0.08);
    legs.leaf(v(-0.24, -0.02, side * 0.05), ankle, v(0, 0, 1), 0.055, skin.side, membrane[1], 0.8);
    for (const apart of [-0.03, 0, 0.03]) {
      const toe = v(-0.16, -0.19, side * 0.08 + apart);
      legs.spike(toe, v(-0.08, -0.26, side * 0.07 + apart * 1.6), 0.028, crest, clawTip, 4);
    }
    if (fur) legs.add(new IcosahedronGeometry(0.06, 0).translate(-0.18, -0.12, side * 0.07), fur);
  }

  const neck = new Sculpt();
  new Tube([
    [0.22, 0.06, 0.07, 0.065],
    [0.33, 0.16, 0.05, 0.047],
    [0.42, 0.25, 0.045, 0.043],
  ]).skin(neck, paint, { steps: 5, sides: 7 });

  // Two rings of tufts that point back over its shoulders.
  if (fur)
    for (const [ring, size] of [0.15, 0.13].entries())
      for (let i = 0; i < 9; i++) {
        const turn = ((i + ring / 2) / 9) * 2 * Math.PI;
        const out = v(0, Math.cos(turn), Math.sin(turn));
        const from = v(0.26 + ring * 0.05, 0.09 + ring * 0.05, 0).addScaledVector(out, 0.04);
        const tip = v(0.14 + ring * 0.06, 0.09 + ring * 0.05, 0).addScaledVector(out, size);
        neck.spike(from, tip, 0.05, fur, i % 2 ? fur : 0xc4dcf0, 4);
      }

  const head = new Sculpt();
  new Tube([
    [0.37, 0.26, 0.05, 0.048],
    [0.47, 0.28, 0.075, 0.064],
    [0.57, 0.265, 0.05, 0.042],
  ]).skin(head, paint, { steps: 5, sides: 8 });
  head.leaf(v(0.5, 0.278, 0), v(0.92, 0.2, 0), v(0, 1, 0), 0.085, beak, beakTip, 0.55, 0.2);
  head.leaf(v(0.5, 0.31, 0), v(0.14, 0.49, 0), v(0.5, 1, 0), 0.12, crest, crestTip, 0.2, 0.35);
  eye(head, [0.495, 0.3, 0.05], 0.034, { iris: 0xffe14a, lid: skin.back, angry: 0.35 });
  const jaw = new Sculpt();
  jaw.leaf(v(0.52, 0.238, 0), v(0.88, 0.198, 0), v(0, 0, 1), 0.06, MOUTH, beakTip, 0.5, 0.2);

  return {
    body: body.build([0, -HIGH, 0]),
    middle: HIGH,
    neck: joint(NECK, neck),
    head: joint(HEAD, head),
    headScale: 1.25,
    jaw: joint(JAW, jaw),
    tail: [joint(HIP, legs)],
    legs: [],
    wings: both.map((side) => wing(side, colors)),
    grip: [-0.12, HIGH - 0.22, 0],
  };
}

/** Both fly and fall alike. */
const alike = {
  scale: 1.15,
  walk: flap,
  defeats: [spinDown(0.62), nosedive(0.55)],
  halfWidth: 0.14,
  healthBar: { width: 0.75, above: 2.35 },
  raid: { favorite: 'food', carriesOff: true },
} as const satisfies Partial<DinoLook>;

export const pteranodonLooks: DinoLooks = [
  { ...alike, name: 'Sky porter', build: () => flyer(cliffs) },
  { ...alike, name: 'Snowsail', build: () => flyer(snow) },
];
