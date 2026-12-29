import { CylinderGeometry, Quaternion, Vector3 } from 'three';
import { snowOn } from './coat';
import { bowOut, dizzyFaint, topple } from './defeats';
import { sturdyLeg, sturdyThigh } from './horned';
import type { Build, DinoLooks, Joint } from './look';
import { Sculpt, Tube, v } from './sculpt';
import { both, type Eyes, eye, MOUTH, type Skin, shaded } from './theropod';
import { heavyPlod, lowAmble, tailWhip } from './walks';

const { PI, cos, sin } = Math;

/** Its big plates, from the back to the front. The rules have as many. */
const PLATES = 6;

/** Where a plate stands. */
interface Slot {
  readonly at: Vector3;
  /** Straight up from its back, and along it towards the head. */
  readonly up: Vector3;
  readonly along: Vector3;
  readonly side: 1 | -1;
  /** Its height. */
  readonly size: number;
}

interface Parts {
  readonly body: Sculpt;
  readonly neck: Sculpt;
  readonly head: Sculpt;
  readonly thighs: readonly Sculpt[];
  readonly tailAt: (t: number) => Sculpt;
  readonly tubes: Readonly<Record<'body' | 'neck' | 'tail' | 'skull' | 'leg', Tube>>;
}

interface Design {
  readonly skin: Skin;
  readonly eyes: Eyes;
  readonly spike: readonly [color: number, tip: number];
  readonly plate: (to: Sculpt, slot: Slot) => void;
  readonly dress: (parts: Parts) => void;
}

const trunk = new Tube([
  [-0.54, 0.57, 0.12, 0.13],
  [-0.38, 0.64, 0.215, 0.21],
  [-0.14, 0.675, 0.265, 0.255],
  [0.1, 0.61, 0.24, 0.235],
  [0.3, 0.51, 0.165, 0.165],
  [0.41, 0.47, 0.11, 0.11],
]);
const neckTube = new Tube([
  [0.28, 0.51, 0.14, 0.14],
  [0.44, 0.46, 0.105, 0.105],
  [0.55, 0.46, 0.085, 0.085],
]);
const tail = new Tube(
  [
    [-0.46, 0.59, 0.155, 0.155],
    [-0.68, 0.52, 0.105, 0.105],
    [-0.92, 0.48, 0.065, 0.065],
    [-1.16, 0.51, 0.02, 0.02],
  ],
  { backwards: true },
);
const skull = new Tube(
  [
    [0.49, 0.47, 0.065, 0.07],
    [0.57, 0.48, 0.095, 0.092],
    [0.68, 0.455, 0.075, 0.072],
    [0.79, 0.425, 0.05, 0.048],
    [0.86, 0.405, 0.025, 0.03],
  ],
  { boxy: 0.85 },
);

/** Where a plate goes, from 0 at the back to PLATES - 1 at the front. */
function slotOf(i: number): Slot {
  const t = 0.13 + i * 0.145;
  const side = i % 2 ? -1 : 1;
  const angle = side * 0.3;
  return {
    at: trunk.at(t, angle, -0.03),
    up: trunk.out(t, angle),
    along: trunk.along(t),
    side,
    size: 0.25 + 0.15 * sin((PI * (i + 0.7)) / (PLATES + 0.4)),
  };
}

/** One plate, which turns around its own middle when it is knocked off. */
function plateOf({ plate }: Design, i: number): Joint {
  const slot = slotOf(i);
  const sculpt = new Sculpt();
  plate(sculpt, slot);
  const { x, y, z } = slot.at.clone().addScaledVector(slot.up, slot.size / 2);
  return { pivot: [x, y, z], shape: sculpt.build([x, y, z]) };
}

function stegosaurus(design: Design): Build {
  const { skin, eyes, spike, plate, dress } = design;
  const [body, neck, head, jaw] = [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const tails = [new Sculpt(), new Sculpt()] as const;
  const tailAt = (t: number) => (t < 0.48 ? tails[0] : tails[1]);
  const legs = both.flatMap((side) => [
    sturdyLeg(skin, [-0.3, 0.48, side * 0.17], 1.16),
    sturdyLeg(skin, [0.2, 0.41, side * 0.155], 0.96),
  ]);
  const paint = shaded(skin);
  trunk.skin(body, paint, { steps: 11, sides: 12 });
  neckTube.skin(neck, paint, { steps: 3, sides: 8 });
  tail.skin(tails[0], paint, { steps: 3, sides: 8, until: 0.52 });
  tail.skin(tails[1], paint, { steps: 4, sides: 8, from: 0.48 });
  skull.skin(head, (t, a) => (t > 0.8 ? 0x4a3a34 : a < 1 ? skin.back : skin.side), { steps: 7 });
  new Tube(
    [
      [0.54, 0.412, 0.035, 0.068],
      [0.69, 0.388, 0.03, 0.052],
      [0.82, 0.383, 0.014, 0.026],
    ],
    { boxy: 0.85 },
  ).skin(jaw, (t, a) => (t > 0.75 ? 0x4a3a34 : a < 0.9 ? MOUTH : skin.belly), {
    steps: 4,
    sides: 8,
  });
  eye(head, [0.645, 0.495, 0.064], 0.045, eyes);
  for (const side of both) skull.spot(head, 0.9, side * 0.9, 0.011, 0x2a1d22);

  // Small ones on its neck and tail stay on.
  for (const [i, t] of [0.35, 0.72].entries())
    plate(neck, small(neckTube, t, i % 2 ? 1 : -1, 0.15 - i * 0.03));
  for (const [i, t] of [0.12, 0.27, 0.42, 0.56].entries())
    plate(tailAt(t), small(tail, t, i % 2 ? 1 : -1, 0.19 - i * 0.03));
  // Four spikes on the end of its tail.
  for (const side of both) {
    for (const [t, long] of [
      [0.76, 0.25],
      [0.9, 0.21],
    ] as const) {
      const from = tail.at(t, side * 0.9, -0.015);
      const to = from.clone().add(v(-0.1, 0.13, side * 0.17).setLength(long));
      tails[1].spike(from, to, 0.062, spike[0], spike[1], 5);
    }
  }
  dress({
    body,
    neck,
    head,
    thighs: legs.map(({ thigh }) => thigh),
    tailAt,
    tubes: { body: trunk, neck: neckTube, tail, skull, leg: sturdyThigh },
  });
  const joint = (x: number, y: number, sculpt: Sculpt): Joint => ({
    pivot: [x, y, 0],
    shape: sculpt.build([x, y, 0]),
  });
  return {
    body: body.build(),
    middle: 0.55,
    neck: joint(0.32, 0.5, neck),
    head: joint(0.52, 0.465, head),
    headScale: 1.4,
    jaw: joint(0.54, 0.41, jaw),
    tail: [joint(-0.46, 0.58, tails[0]), joint(-0.77, 0.5, tails[1])],
    legs: legs.map(({ finish }) => finish()),
    plates: Array.from({ length: PLATES }, (_, i) => plateOf(design, i)),
  };
}

function small(tube: Tube, t: number, side: 1 | -1, size: number): Slot {
  const angle = side * 0.3;
  // Tails run backwards, and all plates lean the same way.
  const along = tube.along(t);
  if (along.x < 0) along.negate();
  return { at: tube.at(t, angle, -0.02), up: tube.out(t, angle), along, side, size };
}

/** Ember: dark slate, with plates that glow like coals from yellow to red. */
const ember: Design = {
  skin: {
    back: 0x33404f,
    side: 0x546779,
    belly: 0xe2d5c0,
    leg: 0x45576a,
    foot: 0x28323e,
    claw: 0xf1dfbd,
  },
  eyes: { iris: 0xffa02e, lid: 0x33404f, angry: 0.25 },
  spike: [0xf1dfbd, 0xfffaf0],
  plate: (to, { at, up, along, size }) => {
    const tip = (share: number) =>
      at
        .clone()
        .addScaledVector(up, size * share)
        .addScaledVector(along, -0.12 * size * share);
    to.leaf(tip(-0.3), tip(1.18), along, size * 1.12, 0xa8231c, 0xe23f22, 0.09, 0.45);
    to.leaf(tip(-0.12), tip(0.98), along, size * 0.76, 0xff7a1f, 0xffa62b, 0.2, 0.45);
    to.leaf(tip(0), tip(0.76), along, size * 0.4, 0xffc93a, 0xffe37a, 0.5, 0.45);
  },
  dress: ({ body, neck, thighs, tailAt, tubes }) => {
    for (const side of both) {
      for (const [t, a, r] of [
        [0.2, 1.2, 0.036],
        [0.33, 1.55, 0.028],
        [0.44, 1.15, 0.042],
        [0.57, 1.5, 0.032],
        [0.7, 1.15, 0.036],
        [0.83, 1.4, 0.026],
      ] as const)
        tubes.body.spot(body, t, side * a, r, 0xff8a2b);
      for (const t of [0.15, 0.36, 0.56])
        tubes.tail.spot(tailAt(t), t, side * 1.2, 0.03 - t * 0.02, 0xff8a2b);
      tubes.neck.spot(neck, 0.4, side * 1.3, 0.026, 0xff8a2b);
      for (const thigh of thighs) tubes.leg.stripe(thigh, 0.5, 0.045, 0.8, 0x28323e, side * 1.5);
    }
  },
};

/** Shieldbearer: warm sand, with round plates painted like the shields of a tribe. */
const shieldbearer: Design = {
  skin: {
    back: 0xa8592f,
    side: 0xdf9f62,
    belly: 0xfff0d3,
    leg: 0xc58348,
    foot: 0x663a22,
    claw: 0xfff0d3,
  },
  eyes: { iris: 0x6fd0c4, lid: 0xa8592f, angry: 0.15 },
  spike: [0x663a22, 0xfff0d3],
  plate: (to, { at, up, along, side, size }) => {
    const face = along.clone().cross(up).normalize();
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), face);
    const middle = at.clone().addScaledVector(up, size * 0.52);
    const disc = (radius: number, thick: number, color: number, sides = 9) =>
      to.add(
        new CylinderGeometry(radius * size, radius * size, thick, sides)
          .applyQuaternion(turn)
          .translate(middle.x, middle.y, middle.z),
        color,
      );
    disc(0.56, 0.03, 0x5a3320);
    disc(0.48, 0.042, side === 1 ? 0xf6e3bb : 0x2f8f9c);
    disc(0.33, 0.052, side === 1 ? 0xd2452d : 0xf6e3bb);
    disc(0.16, 0.075, side === 1 ? 0xf6e3bb : 0xd2452d, 7);
  },
  dress: ({ body, neck, head, thighs, tailAt, tubes }) => {
    const dark = 0x8a4524;
    [0.2, 0.34, 0.48, 0.62, 0.76, 0.9].forEach((t, i) => {
      for (const side of both)
        tubes.body.stripe(body, t, 0.055, i % 2 ? 0.55 : 0.4, dark, side * 1.15);
    });
    for (const side of both) {
      tubes.neck.stripe(neck, 0.45, 0.045, 0.5, dark, side * 1.2);
      tubes.skull.line(head, 0.15, 0.75, side * 1.8, 0.05, 0x2f8f9c);
      for (const thigh of thighs) {
        tubes.leg.stripe(thigh, 0.38, 0.045, 0.9, 0x2f8f9c, side * 1.5);
        tubes.leg.stripe(thigh, 0.62, 0.035, 0.8, 0xfff0d3, side * 1.5);
      }
    }
    for (const t of [0.66, 0.82]) tubes.tail.stripe(tailAt(t), t, 0.05, 2.8, 0x2f8f9c);
  },
};

/** Crystal: deep violet, with clusters of ice blue crystals in place of plates. */
const crystal: Design = {
  skin: {
    back: 0x47336f,
    side: 0x7257a3,
    belly: 0xe5daf3,
    leg: 0x5f4790,
    foot: 0x30234d,
    claw: 0xd6fbff,
  },
  eyes: { iris: 0x8ff6ff, cat: true, lid: 0x47336f, angry: 0.35 },
  spike: [0x3fb9da, 0xe6ffff],
  plate: (to, { at, up, along, size }) => {
    for (const [ahead, long, wide, color, tip] of [
      [0, 1.12, 0.36, 0x46c4e4, 0xd9ffff],
      [0.42, 0.78, 0.27, 0x2f9fce, 0x9fefff],
      [-0.44, 0.7, 0.26, 0x3aaed8, 0xb8f6ff],
      [0.14, 0.5, 0.24, 0x7be3f2, 0xeaffff],
    ] as const) {
      const from = at.clone().addScaledVector(along, ahead * 0.3 * size);
      const end = from
        .clone()
        .addScaledVector(up, size * long)
        .addScaledVector(along, ahead * 0.75 * size);
      to.spike(from, end, size * wide, color, tip, 5);
    }
  },
  dress: ({ body, neck, head, thighs, tailAt, tubes }) => {
    const glow = 0x6fe3f2;
    for (const side of both) {
      tubes.body.line(body, 0.05, 0.98, side * 1.3, 0.05, glow);
      tubes.neck.line(neck, 0.02, 0.98, side * 1.3, 0.04, glow);
      tubes.tail.line(tailAt(0.1), 0.02, 0.48, side * 1.3, 0.04, glow);
      tubes.tail.line(tailAt(0.6), 0.5, 0.9, side * 1.3, 0.026, glow);
      tubes.skull.line(head, 0.05, 0.5, side * 1.6, 0.035, glow);
      for (const t of [0.26, 0.42, 0.58, 0.74]) {
        const from = tubes.body.at(t, side * 1.55, -0.01);
        body.spike(
          from,
          from.clone().add(v(-0.03, 0.02, side * 0.07)),
          0.05,
          0x3aaed8,
          0xd9ffff,
          4,
        );
      }
      for (const thigh of thighs) tubes.leg.stripe(thigh, 0.45, 0.035, 0.7, glow, side * 1.5);
    }
  },
};

/** Lilyplate: green as a pond, with plates like the petals of a lotus, and lily pads on its back. */
const lilyplate: Design = {
  skin: {
    back: 0x2f6b52,
    side: 0x5a9a74,
    belly: 0xe9f0cf,
    leg: 0x44805f,
    foot: 0x24503f,
    claw: 0xf4eed2,
  },
  eyes: { iris: 0xffd45e, lid: 0x2f6b52, angry: 0.1 },
  spike: [0xe58ab4, 0xfff0f6],
  plate: (to, { at, up, along, size }) => {
    const tip = (share: number, ahead = 0) =>
      at
        .clone()
        .addScaledVector(up, size * share)
        .addScaledVector(along, (ahead - 0.1 * share) * size);
    // One petal in the middle, and one that opens to each side.
    for (const ahead of [-0.42, 0.42])
      to.leaf(
        tip(-0.2, ahead * 0.3),
        tip(0.86, ahead),
        along,
        size * 0.62,
        0xc94f86,
        0xe58ab4,
        0.1,
      );
    to.leaf(tip(-0.2), tip(1.16), along, size * 0.86, 0xe06a9c, 0xf6a9c8, 0.14, 0.45);
    to.leaf(tip(0), tip(0.84), along, size * 0.42, 0xf9c4da, 0xfff0f6, 0.4, 0.45);
  },
  dress: ({ body, neck, thighs, tailAt, tubes }) => {
    for (const [i, [t, a, size]] of (
      [
        [0.18, 0.75, 0.1],
        [0.3, -0.85, 0.115],
        [0.43, 0.8, 0.12],
        [0.56, -0.75, 0.1],
        [0.68, 0.85, 0.105],
        [0.8, -0.8, 0.085],
      ] as const
    ).entries())
      pad(body, tubes.body.at(t, a, 0.012), tubes.body.out(t, a), size, i % 2 === 0);
    for (const side of both) {
      for (const [t, a, r] of [
        [0.24, 1.5, 0.03],
        [0.5, 1.6, 0.036],
        [0.74, 1.5, 0.028],
      ] as const)
        tubes.body.spot(body, t, side * a, r, 0xa9d48a);
      tubes.neck.spot(neck, 0.4, side * 1.3, 0.024, 0xa9d48a);
      for (const t of [0.2, 0.42]) tubes.tail.spot(tailAt(t), t, side * 1.2, 0.024, 0xa9d48a);
      for (const thigh of thighs) tubes.leg.stripe(thigh, 0.5, 0.045, 0.8, 0x24503f, side * 1.5);
    }
  },
};

/** A lily pad that lies on its skin, some of them with a flower. */
function pad(to: Sculpt, at: Vector3, out: Vector3, size: number, flower: boolean): void {
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out);
  const round = new CylinderGeometry(size, size * 0.9, 0.018, 9).applyQuaternion(turn);
  to.add(round.translate(at.x, at.y, at.z), flower ? 0x6fb84a : 0x4f9a3a);
  if (!flower) return;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * 2 * PI;
    const petal = v(cos(angle) * size * 0.62, 0.07, sin(angle) * size * 0.62);
    const wide = v(-sin(angle), 0, cos(angle)).applyQuaternion(turn);
    to.leaf(at, at.clone().add(petal.applyQuaternion(turn)), wide, 0.05, 0xff9fc8, 0xfff0f6, 0.4);
  }
}

/** Icicle: blue-grey under snow, with plates that froze into blades of ice, and icicles along its belly. */
const icicle: Design = {
  skin: {
    back: 0x4f6f92,
    side: 0x7f9fbd,
    belly: 0xe6eef6,
    leg: 0x5f7f9e,
    foot: 0x33465c,
    claw: 0xe8f8ff,
  },
  eyes: { iris: 0xffc24a, lid: 0x4f6f92, angry: 0.2 },
  spike: [0x6fc8ec, 0xf4feff],
  plate: (to, { at, up, along, size }) => {
    for (const [ahead, long, wide, color] of [
      [0, 1.18, 0.6, 0x6fc8ec],
      [0.3, 0.8, 0.42, 0x9fe2f8],
      [-0.32, 0.74, 0.42, 0x54b2dc],
    ] as const) {
      const from = at.clone().addScaledVector(along, ahead * 0.5 * size);
      const end = from
        .clone()
        .addScaledVector(up, size * long)
        .addScaledVector(along, (ahead * 0.5 - 0.12) * size);
      to.leaf(from, end, along, size * wide, color, 0xc4ecfb, 0.35, 0.35);
    }
  },
  dress: ({ body, tubes }) => {
    snowOn(body, tubes.body, 9);
    for (const side of both) {
      for (let i = 0; i < 7; i++) {
        const from = tubes.body.at(0.16 + i * 0.1, side * 1.75, -0.02);
        const long = 0.12 + 0.07 * (i % 2);
        body.spike(from, from.clone().add(v(0, -long, 0)), 0.05, 0x9fe2f8, 0xf4feff, 4);
      }
    }
  },
};

const common = {
  scale: 1.16,
  defeats: [topple(0.6), bowOut, dizzyFaint(0.2)],
  halfWidth: 0.26,
  healthBar: { width: 1.05, above: 1.75 },
  raid: { favorite: 'homes', carriesOff: false },
} as const;

export const stegosaurusLooks: DinoLooks = [
  { ...common, name: 'Ember', build: () => stegosaurus(ember), walk: lowAmble },
  { ...common, name: 'Lilyplate', build: () => stegosaurus(lilyplate), walk: lowAmble },
  { ...common, name: 'Shieldbearer', build: () => stegosaurus(shieldbearer), walk: heavyPlod },
  { ...common, name: 'Icicle', build: () => stegosaurus(icicle), walk: heavyPlod },
  { ...common, name: 'Crystal', build: () => stegosaurus(crystal), walk: tailWhip },
];
