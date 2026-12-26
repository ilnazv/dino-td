import { CylinderGeometry, IcosahedronGeometry, type Vector3 } from 'three';
import type { Build, Joint, Leg, Triple } from './look';
import { Sculpt, Tube, v } from './sculpt';
import { both, type Eyes, eye, MOUTH, type Skin, shaded } from './theropod';

const { sin, cos, PI, abs } = Math;

export interface Frill {
  readonly radius: number;
  /** Colours from the middle to the edge. */
  readonly bands: readonly [number, number, number];
  readonly under: number;
}

export interface Horns {
  /** How long they are, where 1 is normal. */
  readonly brow: number;
  readonly nose: number;
  /** Whether the left one over the eyes is cut short. */
  readonly broken?: boolean;
  readonly color: number;
  readonly tip: number;
}

/** What there is to add details to. */
export interface Parts {
  readonly body: Sculpt;
  readonly head: Sculpt;
  readonly jaw: Sculpt;
  readonly neck: Sculpt;
  readonly thighs: readonly Sculpt[];
  readonly shins: readonly Sculpt[];
  readonly tailAt: (t: number) => Sculpt;
  readonly tubes: Readonly<Record<'body' | 'tail' | 'skull' | 'leg', Tube>>;
  /** A place on the frill: the angle from the top, and how far out from 0 to 1. */
  readonly onFrill: (angle: number, out: number, raise?: number) => Vector3;
}

/** The upper half of a sturdy leg that is 0.2 long. */
export const sturdyThigh = new Tube([
  [0, 0.07, 0.08, 0.06],
  [0, -0.05, 0.115, 0.085],
  [0, -0.22, 0.075, 0.07],
]);

/** A thick leg with a round foot and three nails. Add details to its parts, and then finish it. */
export function sturdyLeg(skin: Skin, hip: Triple, long = 1) {
  const [thigh, shin, foot] = [new Sculpt(), new Sculpt(), new Sculpt()];
  const rear = hip[0] < 0;
  sturdyThigh.skin(thigh, (_, a) => (a > 2.5 ? skin.belly : skin.side), { steps: 4, sides: 8 });
  new Tube([
    [0, 0.02, 0.07, 0.067],
    [rear ? -0.01 : 0.008, -0.08, 0.066, 0.062],
    [0, -0.2, 0.058, 0.058],
  ]).skin(shin, (t) => (t > 0.75 ? skin.foot : skin.leg), { steps: 4, sides: 8 });
  foot.add(new CylinderGeometry(0.062, 0.084, 0.09, 8).translate(0.015, -0.045, 0), skin.foot);
  for (const dz of [0, 0.045, -0.045]) {
    const nail = new IcosahedronGeometry(0.03, 0).scale(1, 0.8, 0.8);
    foot.add(nail.translate(0.085 - abs(dz) * 0.35, -0.066, dz), skin.claw);
  }
  const finish = (): Leg => ({
    hip,
    thigh: 0.2 * long,
    shin: 0.19 * long,
    // Hind knees bend forwards, and front ones backwards.
    knee: rear ? 1 : -1,
    ankle: [-0.115, 0.09],
    stand: 0.115,
    shapes: {
      thigh: thigh.build().scale(1, long, 1),
      shin: shin.build().scale(1, long, 1),
      foot: foot.build(),
    },
  });
  return { thigh, shin, finish };
}

/** Builds a dino on four legs with horns and a frill. `dress` adds the details of one look. */
export function horned(
  skin: Skin,
  frill: Frill,
  horns: Horns,
  eyes: Eyes,
  dress: (parts: Parts) => void,
): Build {
  const legs = [
    sturdyLeg(skin, [-0.3, 0.42, 0.18]),
    sturdyLeg(skin, [0.22, 0.42, 0.18]),
    sturdyLeg(skin, [-0.3, 0.42, -0.18]),
    sturdyLeg(skin, [0.22, 0.42, -0.18]),
  ];
  const tails = [new Sculpt(), new Sculpt()] as const;
  const [body, neck, head, jaw] = [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const tailAt = (t: number) => (t < 0.48 ? tails[0] : tails[1]);

  const trunk = new Tube([
    [-0.5, 0.5, 0.12, 0.13],
    [-0.36, 0.54, 0.23, 0.24],
    [-0.12, 0.555, 0.265, 0.285],
    [0.12, 0.54, 0.25, 0.265],
    [0.32, 0.53, 0.19, 0.2],
    [0.42, 0.53, 0.13, 0.14],
  ]);
  const tail = new Tube(
    [
      [-0.42, 0.53, 0.15, 0.15],
      [-0.6, 0.48, 0.09, 0.09],
      [-0.78, 0.4, 0.05, 0.05],
      [-0.94, 0.33, 0.012, 0.012],
    ],
    { backwards: true },
  );
  const skull = new Tube(
    [
      [0.4, 0.57, 0.14, 0.14],
      [0.52, 0.575, 0.165, 0.17],
      [0.68, 0.53, 0.125, 0.12],
      [0.82, 0.475, 0.085, 0.07],
      [0.93, 0.42, 0.05, 0.03],
    ],
    { boxy: 0.85 },
  );
  const chin = new Tube(
    [
      [0.52, 0.44, 0.05, 0.11],
      [0.7, 0.405, 0.045, 0.075],
      [0.86, 0.375, 0.022, 0.028],
    ],
    { boxy: 0.85 },
  );
  const paint = shaded(skin);
  trunk.skin(body, paint, { steps: 10, sides: 12 });
  tail.skin(tails[0], paint, { steps: 3, sides: 8, until: 0.52 });
  tail.skin(tails[1], paint, { steps: 3, sides: 8, from: 0.48 });
  new Tube([
    [0.26, 0.54, 0.16, 0.17],
    [0.46, 0.56, 0.13, 0.13],
  ]).skin(neck, skin.side, { steps: 2, sides: 8 });
  // The beak is another colour.
  skull.skin(head, (t, a) => (t > 0.8 ? horns.color : a < 1 ? skin.back : skin.side), { steps: 8 });
  chin.skin(jaw, (t, a) => (t > 0.72 ? horns.color : a < 0.9 ? MOUTH : skin.belly), {
    steps: 5,
    sides: 8,
  });
  for (const side of both) skull.spot(head, 0.78, side * 1.1, 0.017, 0x2a2026);
  eye(head, [0.64, 0.615, 0.112], 0.056, eyes);

  const onFrill = (angle: number, out: number, raise = 0): Vector3 => {
    const reach = frill.radius * out * (1 + 0.12 * cos(angle * 2));
    const cup = 0.1 * out * out - 0.02;
    return v(
      0.45 - 0.2 * out * cos(angle) - cup * 0.2 + raise - 0.07 * out,
      0.6 + cos(angle) * reach,
      sin(angle) * reach * 0.98,
    );
  };
  const steps = 16;
  const range = 2.15;
  const angleOf = (i: number) => -range + (2 * range * i) / steps;
  const bands = [0.18, 0.52, 0.8, 1];
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < 3; k++) {
      const edge = (j: number, r: number, raise: number) =>
        onFrill(angleOf(j), r === 1 && j % 2 ? 0.93 : r, raise);
      const [r0, r1] = [bands[k] as number, bands[k + 1] as number];
      const color = frill.bands[k] as number;
      for (const [raise, shown, x] of [
        [0.022, color, 1],
        [-0.022, frill.under, -1],
      ] as const) {
        const out = v(x, 0.2 * x, 0);
        const [a, b] = [edge(i, r0, raise), edge(i + 1, r0, raise)];
        const [c, d] = [edge(i, r1, raise), edge(i + 1, r1, raise)];
        head.tri(a, b, c, shown, out).tri(b, c, d, shown, out);
      }
      if (k === 2) {
        const [a, b] = [edge(i, 1, 0.022), edge(i + 1, 1, 0.022)];
        const [c, d] = [edge(i, 1, -0.022), edge(i + 1, 1, -0.022)];
        const out = a.clone().sub(v(0.4, 0.6, 0));
        head.tri(a, b, c, color, out).tri(b, c, d, color, out);
      }
    }
  }
  for (const side of both) {
    // Curved, so in three pieces.
    const points = [
      v(0.57, 0.68, side * 0.085),
      v(0.68, 0.8, side * 0.125),
      v(0.82, 0.88, side * 0.15),
      v(0.98, 0.93, side * 0.145),
    ].map((p, i, all) => (i === 0 ? p : (all[0] as Vector3).clone().lerp(p, horns.brow)));
    const wide = [0.052, 0.042, 0.027, 0.002];
    for (let i = 0; i < (horns.broken && side === 1 ? 2 : 3); i++) {
      const [a, b] = [points[i] as Vector3, points[i + 1] as Vector3];
      const [ra, rb] = [wide[i] as number, wide[i + 1] as number];
      new Tube(
        [
          [a.x, a.y, ra, ra],
          [b.x, b.y, rb, rb],
        ],
        { z: (a.z + b.z) / 2 },
      ).skin(head, i === 2 ? horns.tip : horns.color, { sides: 6, steps: 1 });
    }
    // Cheeks.
    head.spike(v(0.58, 0.47, side * 0.13), v(0.55, 0.4, side * 0.23), 0.07, horns.color, horns.tip);
  }
  head.spike(
    v(0.79, 0.54, 0),
    v(0.85, 0.55 + 0.17 * horns.nose, 0),
    0.085,
    horns.color,
    horns.tip,
    6,
  );

  dress({
    body,
    head,
    jaw,
    neck,
    thighs: legs.map(({ thigh }) => thigh),
    shins: legs.map(({ shin }) => shin),
    tailAt,
    tubes: { body: trunk, tail, skull, leg: sturdyThigh },
    onFrill,
  });

  const joint = (x: number, y: number, sculpt: Sculpt): Joint => ({
    pivot: [x, y, 0],
    shape: sculpt.build([x, y, 0]),
  });
  return {
    body: body.build(),
    middle: 0.5,
    neck: joint(0.32, 0.54, neck),
    head: joint(0.44, 0.56, head),
    jaw: joint(0.54, 0.45, jaw),
    tail: [joint(-0.42, 0.52, tails[0]), joint(-0.67, 0.45, tails[1])],
    legs: legs.map(({ finish }) => finish()),
  };
}

/** Small horns around the edge of the frill. */
export function studs(
  head: Sculpt,
  onFrill: Parts['onFrill'],
  count: number,
  size: number,
  color: number,
  tip: number,
) {
  for (let i = 0; i < count; i++) {
    const angle = -1.95 + (3.9 * i) / (count - 1);
    const from = onFrill(angle, 0.95);
    head.spike(
      from,
      from.clone().add(from.clone().sub(onFrill(angle, 0.3)).setLength(size)),
      0.07,
      color,
      tip,
      4,
    );
  }
}

/** A round patch on the frill. */
export function disc(
  to: Sculpt,
  onFrill: Parts['onFrill'],
  angle: number,
  out: number,
  radius: number,
  color: number,
  raise: number,
): void {
  const middle = onFrill(angle, out, raise);
  const edge = (i: number) => {
    const a = (i / 8) * 2 * PI;
    return onFrill(angle + (cos(a) * radius) / (0.44 * out), out + (sin(a) * radius) / 0.44, raise);
  };
  for (let i = 0; i < 8; i++) to.tri(middle, edge(i), edge(i + 1), color, v(1, 0.2, 0));
}
