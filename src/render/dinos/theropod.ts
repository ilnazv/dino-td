import { type BufferGeometry, IcosahedronGeometry, type Vector3 } from 'three';
import type { Build, Joint, Leg, Triple } from './look';
import { type Ring, Sculpt, Tube, v } from './sculpt';

/** The left and the right side. */
export const both = [1, -1] as const;

export const MOUTH = 0xb8485a;

/** Its colours. */
export interface Skin {
  readonly back: number;
  readonly side: number;
  readonly belly: number;
  readonly leg: number;
  readonly foot: number;
  readonly claw: number;
}

/** Its proportions. The rings run from the back of each part to its front, or to the tip of the tail. */
export interface Shape {
  readonly headScale: number;
  readonly body: readonly Ring[];
  readonly neck: readonly Ring[];
  readonly skull: readonly Ring[];
  readonly jaw: readonly Ring[];
  readonly jawAt: readonly [number, number];
  readonly tail: readonly Ring[];
  readonly hip: readonly [number, number, number];
  readonly thigh: readonly [length: number, thick: number];
  readonly shin: readonly [length: number, thick: number];
  readonly ankle: readonly [number, number];
  readonly stand: number;
  readonly arm: { readonly at: readonly [number, number, number]; readonly size: number };
  readonly eye: { readonly at: readonly [number, number, number]; readonly radius: number };
  readonly teeth: number;
}

/** What there is to add details to. */
export interface Parts {
  readonly body: Sculpt;
  readonly neck: Sculpt;
  readonly head: Sculpt;
  readonly jaw: Sculpt;
  readonly arms: readonly [Sculpt, Sculpt];
  readonly thighs: readonly [Sculpt, Sculpt];
  readonly shins: readonly [Sculpt, Sculpt];
  readonly feet: readonly [Sculpt, Sculpt];
  /** The part of the tail that has this place on it. */
  readonly tailAt: (t: number) => Sculpt;
  readonly tubes: Readonly<
    Record<'body' | 'neck' | 'skull' | 'jaw' | 'tail' | 'thigh' | 'shin', Tube>
  >;
}

/** Darker along the back and light underneath. */
export function shaded({ back, side, belly }: Pick<Skin, 'back' | 'side' | 'belly'>) {
  return (_: number, angle: number) => (angle < 0.9 ? back : angle < 2.1 ? side : belly);
}

export interface Eyes {
  readonly iris: number;
  /** The colour of the brows, if it has any. */
  readonly lid?: number;
  /** Narrow pupils. */
  readonly cat?: boolean;
  /** How far the brows are tilted, in radians. */
  readonly angry?: number;
}

/** The colour of all pupils. */
export const PUPIL = 0x17131c;

/** A pair of eyes that shine, under brows. */
export function eye(
  to: Sculpt,
  [x, y, z]: readonly [number, number, number],
  radius: number,
  { iris, lid, cat = false, angry = 0 }: Eyes,
): void {
  for (const side of both) {
    const place = (shape: BufferGeometry, dx: number, dy: number, dz: number) =>
      shape.translate(x + dx * radius, y + dy * radius, side * (z + dz * radius));
    to.add(place(new IcosahedronGeometry(radius, 1).scale(1, 1, 0.75), 0, 0, 0), iris);
    const pupil = new IcosahedronGeometry(radius * 0.6, 1).scale(cat ? 0.5 : 1, 1.15, 0.6);
    to.add(place(pupil, 0.24, 0.2, 0.42), PUPIL);
    const glint = new IcosahedronGeometry(radius * 0.24, 0);
    to.add(place(glint, 0.46, 0.62, 0.66), 0xffffff);
    if (lid === undefined) continue;
    const brow = new IcosahedronGeometry(radius * 1.12, 1).scale(1.2, 0.34, 0.6).rotateZ(-angry);
    to.add(place(brow, 0.02, 0.8, -0.38), lid);
  }
}

/** Three toes with claws. Returns how far in front of the ankle they end. */
function footOf(
  to: Sculpt,
  [back, high]: readonly [number, number],
  thick: number,
  skin: Skin,
  sickle: boolean,
): number {
  const ball: [number, number] = [-back * 0.45, -high + thick * 0.75];
  new Tube([
    [0, 0.01, thick * 0.95, thick * 0.9],
    [ball[0] * 0.6, ball[1] * 0.55, thick * 0.72, thick * 0.72],
    [ball[0], ball[1], thick * 0.75, thick],
  ]).skin(to, skin.foot, { sides: 6, steps: 3 });
  const ground = -high + thick * 0.38;
  const length = -back * 0.62;
  for (const turn of [-0.6, 0, 0.6]) {
    const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
    const from = v(ball[0] - 0.01, ground + thick * 0.2, dz * thick * 0.4);
    const tip = v(ball[0] + dx * length, ground, dz * length * 1.05);
    to.leaf(from, tip, v(-dz, 0, dx), thick * 1.15, skin.foot, skin.foot, 0.7, 0.45);
    const claw = tip.clone().add(v(dx * thick * 1.1, -thick * 0.25, dz * thick * 1.1));
    to.spike(
      tip.clone().add(v(-dx * 0.012, 0, -dz * 0.012)),
      claw,
      thick * 0.7,
      skin.claw,
      skin.claw,
      4,
    );
  }
  if (sickle) {
    const from = v(ball[0] + 0.01, ball[1] + thick * 0.3, 0);
    const tip = from.clone().add(v(0.05, 0.075, 0));
    to.leaf(from, tip, v(1, 0, 0), 0.034, skin.claw, skin.claw, 0.8, 0.3);
  }
  return ball[0] + length + thick * 1.1;
}

function armOf(to: Sculpt, shape: Shape, side: number, skin: Skin): void {
  const [x, y, z] = shape.arm.at;
  const { size } = shape.arm;
  const at = (dx: number, dy: number, dz: number) =>
    v(x + dx * size, y + dy * size, side * (z + dz * size));
  const limb = (a: Vector3, b: Vector3, from: number, until: number, color: number) =>
    new Tube(
      [
        [a.x, a.y, from, from],
        [b.x, b.y, until, until],
      ],
      { z: (a.z + b.z) / 2 },
    ).skin(to, color, { sides: 6, steps: 1 });
  limb(at(0, 0.02, 0), at(-0.02, -0.12, 0.02), 0.04 * size, 0.028 * size, skin.side);
  limb(at(-0.025, -0.11, 0.02), at(0.11, -0.13, 0.02), 0.028 * size, 0.022 * size, skin.leg);
  for (const spread of [-0.03, 0, 0.03]) {
    to.spike(
      at(0.1, -0.13, 0.02 + spread * 0.5),
      at(0.17, -0.165 - Math.abs(spread) * 0.3, 0.02 + spread),
      0.022 * size,
      skin.foot,
      skin.claw,
      4,
    );
  }
}

/** Builds a dino on two legs. `dress` adds what makes one look different from another. */
export function theropod(
  shape: Shape,
  skin: Skin,
  eyes: Eyes,
  dress: (parts: Parts) => void,
  /** `sickle` adds a big raised claw to each foot. */
  { sickle = false } = {},
): Build {
  const pair = (): [Sculpt, Sculpt] => [new Sculpt(), new Sculpt()];
  const tails = [new Sculpt(), new Sculpt(), new Sculpt()] as const;
  const tailAt = (t: number) => (t < 0.3 ? tails[0] : t < 0.64 ? tails[1] : tails[2]);
  const [thighLength, thighThick] = shape.thigh;
  const [shinLength, shinThick] = shape.shin;
  const parts: Parts = {
    body: new Sculpt(),
    neck: new Sculpt(),
    head: new Sculpt(),
    jaw: new Sculpt(),
    arms: pair(),
    thighs: pair(),
    shins: pair(),
    feet: pair(),
    tailAt,
    tubes: {
      body: new Tube(shape.body),
      neck: new Tube(shape.neck),
      skull: new Tube(shape.skull, { boxy: 0.8 }),
      jaw: new Tube(shape.jaw, { boxy: 0.8 }),
      tail: new Tube(shape.tail, { backwards: true }),
      thigh: new Tube([
        [0, 0.05, thighThick * 0.7, thighThick * 0.5],
        [0.012, -thighLength * 0.25, thighThick * 1.1, thighThick * 0.72],
        [0.01, -thighLength * 0.7, thighThick * 0.8, thighThick * 0.55],
        [0, -thighLength * 1.04, shinThick * 1.05, shinThick],
      ]),
      shin: new Tube([
        [0, 0.012, shinThick * 1.05, shinThick],
        [-0.012, -shinLength * 0.3, shinThick * 1.15, shinThick * 1.05],
        [0, -shinLength, shinThick * 0.72, shinThick * 0.72],
      ]),
    },
  };
  const { tubes } = parts;
  const paint = shaded(skin);
  tubes.body.skin(parts.body, paint, { steps: 9 });
  tubes.neck.skin(parts.neck, paint, { steps: 6, sides: 8 });
  tubes.skull.skin(parts.head, (_, a) => (a < 1 ? skin.back : skin.side), { steps: 7 });
  tubes.jaw.skin(parts.jaw, (_, a) => (a < 0.9 ? MOUTH : skin.belly), { steps: 5, sides: 8 });
  tails.forEach((tail, i) => {
    const [from, until] = [
      [0, 0.33],
      [0.3, 0.67],
      [0.64, 1],
    ][i] as [number, number];
    tubes.tail.skin(tail, paint, { steps: 4, sides: 8, from, until });
  });
  // The roof of its mouth, and teeth.
  for (const side of both) {
    for (let i = 0; i < shape.teeth; i++) {
      const t = 0.52 + (0.42 * i) / Math.max(1, shape.teeth - 1);
      const from = tubes.skull.at(t, side * 2.25, -0.006);
      parts.head.spike(from, from.clone().add(v(0.004, -0.042, 0)), 0.026, 0xfff6e0, 0xfff6e0, 4);
    }
    // Nostrils.
    tubes.skull.spot(parts.head, 0.93, side * 0.9, 0.011, 0x2a1d22);
  }
  eye(parts.head, shape.eye.at, shape.eye.radius, eyes);
  let toes = 0;
  both.forEach((side, i) => {
    armOf(parts.arms[i] as Sculpt, shape, side, skin);
    tubes.thigh.skin(
      parts.thighs[i] as Sculpt,
      (t, a) => (a > 2.4 ? skin.belly : t > 0.7 ? skin.leg : skin.side),
      { steps: 5, sides: 8 },
    );
    tubes.shin.skin(parts.shins[i] as Sculpt, (t) => (t > 0.6 ? skin.foot : skin.leg), {
      steps: 4,
      sides: 6,
    });
    toes = footOf(parts.feet[i] as Sculpt, shape.ankle, shinThick * 0.8, skin, sickle);
  });
  dress(parts);

  const joint = (pivot: Triple, sculpt: Sculpt): Joint => ({ pivot, shape: sculpt.build(pivot) });
  const along = (tube: Tube, t: number, sculpt: Sculpt) => joint(tube.centre(t).toArray(), sculpt);
  const [hx, hy, hz] = shape.hip;
  const [ax, ay, az] = shape.arm.at;
  return {
    body: parts.body.build(),
    middle: hy,
    neck: along(tubes.neck, 0.1, parts.neck),
    head: along(tubes.neck, 0.95, parts.head),
    headScale: shape.headScale,
    jaw: joint([...shape.jawAt, 0], parts.jaw),
    tail: tails.map((tail, i) => along(tubes.tail, [0.04, 0.32, 0.66][i] ?? 0, tail)),
    arms: both.map((side, i) => joint([ax, ay, side * az], parts.arms[i] as Sculpt)),
    legs: both.map(
      (side, i): Leg => ({
        hip: [hx, hy, side * hz],
        thigh: thighLength,
        shin: shinLength,
        knee: 1,
        // Its feet roll over the tips of their claws.
        ankle: [-toes, shape.ankle[1]],
        stand: shape.stand + shape.ankle[0] + toes,
        shapes: {
          thigh: (parts.thighs[i] as Sculpt).build(),
          shin: (parts.shins[i] as Sculpt).build(),
          foot: (parts.feet[i] as Sculpt).build(),
        },
      }),
    ),
  };
}
