import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, type Vector3 } from 'three';
import { rand } from '../render/noise';
import type { JointSpec, LegSpec, RigSpec } from './rig';
import { Sculpt, Tube, v } from './sculpt';
import { both, eye, type Skin, shaded } from './theropod';

const { sin, cos, PI, abs } = Math;

interface Frill {
  /** How far it reaches at each angle, from 0 at the top to pi at the bottom. */
  readonly radius: number;
  /** Colours from the middle to the edge. */
  readonly bands: readonly [number, number, number];
  readonly under: number;
}

interface Horns {
  readonly brow: number;
  readonly nose: number;
  readonly color: number;
  readonly tip: number;
  /** Cuts the left one short. */
  readonly broken?: boolean;
}

interface Parts {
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

function horned(
  skin: Skin,
  frill: Frill,
  horns: Horns,
  eyes: { iris: number; lid: number; angry?: number },
  dress: (parts: Parts) => void,
): RigSpec {
  const four = () => [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const tails = [new Sculpt(), new Sculpt()] as const;
  const [body, neck, head, jaw] = [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const [thighs, shins, feet] = [four(), four(), four()];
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
  const leg = new Tube([
    [0, 0.07, 0.08, 0.06],
    [0, -0.05, 0.115, 0.085],
    [0, -0.22, 0.075, 0.07],
  ]);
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
  chin.skin(jaw, (t, a) => (t > 0.72 ? horns.color : a < 0.9 ? 0xb8485a : skin.belly), {
    steps: 5,
    sides: 8,
  });
  for (const side of both) skull.spot(head, 0.78, side * 1.1, 0.017, 0x2a2026);
  eye(head, [0.64, 0.615, 0.112], 0.056, eyes.iris, eyes);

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
    const cut = horns.broken && side === 1 ? 2 : 3;
    const wide = [0.052, 0.042, 0.027, 0.002];
    for (let i = 0; i < cut; i++) {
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

  thighs.forEach((thigh, i) => {
    const rear = i % 2 === 0;
    leg.skin(thigh, (_, a) => (a > 2.5 ? skin.belly : skin.side), { steps: 4, sides: 8 });
    new Tube([
      [0, 0.02, 0.07, 0.067],
      [rear ? -0.01 : 0.008, -0.08, 0.066, 0.062],
      [0, -0.2, 0.058, 0.058],
    ]).skin(shins[i] as Sculpt, (t) => (t > 0.75 ? skin.foot : skin.leg), { steps: 4, sides: 8 });
    const foot = feet[i] as Sculpt;
    foot.add(new CylinderGeometry(0.062, 0.084, 0.09, 8).translate(0.015, -0.045, 0), skin.foot);
    for (const dz of both.flatMap((s) => (s === 1 ? [0, 0.045] : [-0.045]))) {
      const nail = new IcosahedronGeometry(0.03, 0).scale(1, 0.8, 0.8);
      foot.add(nail.translate(0.085 - abs(dz) * 0.35, -0.066, dz), skin.claw);
    }
  });
  dress({
    body,
    head,
    jaw,
    neck,
    thighs,
    shins,
    tailAt,
    tubes: { body: trunk, tail, skull, leg },
    onFrill,
  });

  const joint = (x: number, y: number, sculpt: Sculpt): JointSpec => ({
    pivot: v(x, y, 0),
    sculpt,
  });
  const legAt = (x: number, side: 1 | -1, i: number): LegSpec => ({
    hip: v(x, 0.42, side * 0.18),
    thigh: 0.2,
    shin: 0.19,
    knee: x < 0 ? 1 : -1,
    ankle: [-0.07, 0.09],
    stand: 0.07,
    side,
    parts: { thigh: thighs[i] as Sculpt, shin: shins[i] as Sculpt, foot: feet[i] as Sculpt },
  });
  return {
    scale: 1.08,
    body,
    neck: joint(0.32, 0.54, neck),
    head: joint(0.44, 0.56, head),
    jaw: joint(0.54, 0.45, jaw),
    tail: [joint(-0.42, 0.52, tails[0]), joint(-0.67, 0.45, tails[1])],
    arms: [],
    legs: [legAt(-0.3, 1, 0), legAt(0.22, 1, 1), legAt(-0.3, -1, 2), legAt(0.22, -1, 3)],
    halfWidth: 0.29,
    middle: 0.5,
  };
}

/** Small horns around the edge of the frill. */
function studs(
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

const classic = () =>
  horned(
    {
      back: 0x3f6f93,
      side: 0x6a9cbb,
      belly: 0xefe6cc,
      leg: 0x568aaa,
      foot: 0x35556e,
      claw: 0xf5ecd4,
    },
    { radius: 0.44, bands: [0x6a9cbb, 0xf3a43a, 0xd9563a], under: 0x3f6f93 },
    { brow: 1, nose: 1, color: 0xefdfb8, tip: 0xfffaf0 },
    { iris: 0xffd55a, lid: 0x3f6f93, angry: 0.2 },
    ({ body, head, thighs, tailAt, tubes, onFrill }) => {
      const dark = 0x2c5373;
      [0.2, 0.36, 0.52, 0.68, 0.84].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.08, i % 2 ? 1.6 : 1.2, dark);
      });
      for (const t of [0.15, 0.32, 0.55, 0.74]) tubes.tail.stripe(tailAt(t), t, 0.06, 1.7, dark);
      // Eyes painted on the frill, to scare.
      for (const side of both) {
        disc(head, onFrill, side * 0.62, 0.62, 0.1, 0xfff1d0, 0.03);
        disc(head, onFrill, side * 0.62, 0.62, 0.066, 0x2f7fa6, 0.036);
        disc(head, onFrill, side * 0.62, 0.62, 0.032, 0x1b2430, 0.042);
        disc(head, onFrill, side * 1.45, 0.66, 0.055, 0xfff1d0, 0.03);
        for (const thigh of thighs) tubes.leg.stripe(thigh, 0.45, 0.045, 0.8, dark, side * 1.5);
      }
      studs(head, onFrill, 11, 0.075, 0xefdfb8, 0xfffaf0);
      tubes.body.crest(
        body,
        { from: 0.14, until: 0.86, count: 7, width: 0.1, lean: 0.4, thick: 0.6 },
        () => 0.05,
        0xefdfb8,
        0xfffaf0,
      );
    },
  );

function disc(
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

const mossback = () =>
  horned(
    {
      back: 0x7d776d,
      side: 0x9c958a,
      belly: 0xcfc4ac,
      leg: 0x8d867b,
      foot: 0x5c564e,
      claw: 0xd9ccb0,
    },
    { radius: 0.43, bands: [0x9c958a, 0x86ad58, 0xb0a698], under: 0x6f695f },
    { brow: 0.92, nose: 0.9, color: 0xe6dabb, tip: 0xb79f76 },
    { iris: 0xffb84a, lid: 0x7d776d },
    ({ body, head, tailAt, tubes, onFrill }) => {
      const mosses = [0x7fa552, 0x86ad58, 0x6b9446, 0x98bd62];
      const pick = (i: number) => mosses[i % 4] as number;
      // Cushions of moss on its back.
      for (let i = 0; i < 24; i++) {
        const [t, a] = [0.14 + 0.74 * rand(i, 1, 5), (rand(i, 2, 5) - 0.5) * 2.1];
        const at = tubes.body.at(t, a, -0.015);
        const size = 0.07 + 0.05 * rand(i, 3, 5);
        body.add(
          new IcosahedronGeometry(size, 1).scale(1.25, 0.6, 1.1).translate(at.x, at.y, at.z),
          pick(i),
        );
      }
      for (let i = 0; i < 14; i++) {
        const at = tubes.body.at(0.16 + 0.7 * rand(i, 4, 5), (rand(i, 5, 5) - 0.5) * 2.4, 0.02);
        const lean = v(
          (rand(i, 6, 5) - 0.5) * 0.08,
          0.11 + 0.05 * rand(i, 7, 5),
          (rand(i, 8, 5) - 0.5) * 0.08,
        );
        body.spike(at, at.clone().add(lean), 0.025, 0x5a9a48, 0x9fce62, 3);
      }
      const toadstool = (t: number, a: number, size: number, color: number) => {
        const at = tubes.body.at(t, a, 0.01);
        body.add(
          new CylinderGeometry(0.022 * size, 0.03 * size, 0.1 * size, 5).translate(
            at.x,
            at.y + 0.05 * size,
            at.z,
          ),
          0xf0e4c8,
        );
        body.add(
          new ConeGeometry(0.075 * size, 0.07 * size, 7).translate(at.x, at.y + 0.12 * size, at.z),
          color,
        );
        for (let i = 0; i < 4; i++) {
          const turn = i * 1.7;
          const spot = new IcosahedronGeometry(0.011 * size, 0);
          body.add(
            spot.translate(
              at.x + cos(turn) * 0.038 * size,
              at.y + 0.127 * size,
              at.z + sin(turn) * 0.038 * size,
            ),
            0xfff6e0,
          );
        }
      };
      toadstool(0.34, 0.45, 1.35, 0xd9553f);
      toadstool(0.42, 0.72, 0.9, 0xd9553f);
      toadstool(0.66, -0.5, 1.1, 0xe08a3e);
      toadstool(0.28, -0.35, 0.9, 0xd9553f);
      const flower = (at: Vector3, color: number, to: Sculpt) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 2 * PI;
          to.leaf(
            at,
            at.clone().add(v(cos(a) * 0.045, 0.02, sin(a) * 0.045)),
            v(-sin(a), 0, cos(a)),
            0.035,
            color,
            color,
            0.3,
          );
        }
        to.add(new IcosahedronGeometry(0.014, 0).translate(at.x, at.y + 0.014, at.z), 0xffd23f);
      };
      flower(tubes.body.at(0.54, 0.35, 0.06), 0xf4a6c4, body);
      flower(tubes.body.at(0.74, 0.55, 0.05), 0xffffff, body);
      flower(tubes.body.at(0.5, -0.6, 0.05), 0xffffff, body);
      flower(onFrill(0.35, 1.02), 0xf4a6c4, head);
      flower(onFrill(-0.9, 1.0), 0xffffff, head);
      // Moss and cracks on the frill and the head.
      for (let i = 0; i < 9; i++) {
        const at = onFrill(-1.2 + i * 0.3, 0.97, -0.01);
        head.add(
          new IcosahedronGeometry(0.045 + 0.02 * rand(i, 9, 5), 1).translate(at.x, at.y, at.z),
          pick(i),
        );
      }
      for (const side of both) {
        for (const [t, a] of [
          [0.3, 1.5],
          [0.5, 1.8],
          [0.62, 1.45],
          [0.78, 1.7],
        ] as const) {
          tubes.body.stripe(body, t, 0.022, 0.32, 0x5c564e, side * a);
        }
      }
      for (const t of [0.1, 0.25, 0.42]) {
        const at = tubes.tail.at(t, 0.1, -0.02);
        tailAt(t).add(
          new IcosahedronGeometry(0.065 - t * 0.05, 1)
            .scale(1.3, 0.7, 1)
            .translate(at.x, at.y, at.z),
          pick(Math.round(t * 20)),
        );
      }
    },
  );

const sunset = () =>
  horned(
    {
      back: 0x9e3530,
      side: 0xcf5a3c,
      belly: 0xffd9a8,
      leg: 0xb84a35,
      foot: 0x55242a,
      claw: 0xffe9c4,
    },
    { radius: 0.42, bands: [0xcf5a3c, 0x1f8f94, 0x46c2b4], under: 0x7c2a30 },
    { brow: 0.8, nose: 1.75, color: 0xffe4b5, tip: 0x55242a },
    { iris: 0x8ff0d8, lid: 0x9e3530, angry: 0.4 },
    ({ body, head, thighs, tailAt, tubes, onFrill }) => {
      const [dark, teal] = [0x55242a, 0x46c2b4];
      // Long spikes all around the frill, longest at the top.
      for (let i = 0; i < 9; i++) {
        const angle = -1.7 + (3.4 * i) / 8;
        const from = onFrill(angle, 0.92);
        const long = 0.12 + 0.17 * cos(angle / 1.5) ** 2;
        const to = from.clone().add(from.clone().sub(onFrill(angle, 0.35)).setLength(long));
        head.spike(from, to, 0.075, 0xffe4b5, dark, 5);
        disc(head, onFrill, angle, 0.67, i % 2 ? 0.03 : 0.045, i % 2 ? 0xffd9a8 : 0xffb03a, 0.03);
      }
      for (const side of both) {
        for (const t of [0.22, 0.36, 0.5, 0.64, 0.78]) {
          tubes.body.stripe(body, t, 0.06, 0.62, dark, side * 1.1);
          tubes.body.spot(body, t + 0.07, side * 0.75, 0.032, teal);
        }
        tubes.skull.line(head, 0.25, 0.8, side * 1.7, 0.04, teal);
        for (const thigh of thighs) {
          tubes.leg.stripe(thigh, 0.35, 0.04, 0.7, dark, side * 1.5);
          tubes.leg.stripe(thigh, 0.6, 0.035, 0.6, dark, side * 1.5);
        }
      }
      tubes.body.line(body, 0.05, 0.97, 0, 0.1, dark);
      for (const t of [0.12, 0.28, 0.44, 0.6, 0.76])
        tubes.tail.stripe(tailAt(t), t, 0.05, 2, t > 0.5 ? teal : dark);
    },
  );

const tank = () =>
  horned(
    {
      back: 0x4b3d63,
      side: 0x6d5a8c,
      belly: 0xd6c4cf,
      leg: 0x5c4b78,
      foot: 0x31283f,
      claw: 0xefe2c4,
    },
    { radius: 0.45, bands: [0x6d5a8c, 0xa996c4, 0xe6d6b0], under: 0x3d3152 },
    { brow: 1.05, nose: 1.2, color: 0xe6d6b0, tip: 0xfff8e6, broken: true },
    { iris: 0xff6a3d, lid: 0x4b3d63, angry: 0.45 },
    ({ body, head, thighs, tailAt, tubes, onFrill }) => {
      const [bone, light, dark] = [0xe6d6b0, 0xfff3d2, 0xb89f78];
      // Overlapping plates of bone in rows down its back.
      for (let row = 0; row < 7; row++) {
        for (let k = -2; k <= 2; k++) {
          const [t, a] = [0.86 - row * 0.115, k * 0.52 + (row % 2) * 0.12 - 0.06];
          const along = tubes.body.along(t);
          const out = tubes.body.out(t, a);
          const from = tubes.body.at(t, a, -0.01);
          const to = from.clone().addScaledVector(along, -0.17).addScaledVector(out, 0.05);
          const color = (row + k + 8) % 3 === 0 ? dark : (row + k + 8) % 3 === 1 ? bone : 0xd4c199;
          body.leaf(from, to, along.clone().cross(out), 0.16, color, light, 0.3, 0.6);
        }
      }
      for (const side of both) {
        // Spikes along both sides.
        for (let i = 0; i < 5; i++) {
          const t = 0.22 + i * 0.14;
          const from = tubes.body.at(t, side * 1.4, -0.01);
          const long = 0.1 + 0.06 * sin((PI * (i + 0.5)) / 5);
          body.spike(from, from.clone().add(v(-0.05, 0.03, side * long)), 0.08, dark, light, 5);
        }
        thighs.forEach((thigh) => {
          const from = tubes.leg.at(0.12, side * 1.5, 0);
          thigh.leaf(
            from,
            tubes.leg.at(0.72, side * 1.5, 0.03),
            v(1, 0, 0),
            0.13,
            bone,
            light,
            0.3,
          );
        });
        disc(head, onFrill, side * 0.7, 0.62, 0.07, 0x4b3d63, 0.03);
        disc(head, onFrill, side * 1.4, 0.62, 0.05, 0x4b3d63, 0.03);
      }
      // A scar on the frill where something bit it.
      for (const d of [0, 0.13, 0.26]) {
        const [a, b] = [onFrill(0.12 + d, 0.4, 0.034), onFrill(0.02 + d, 0.86, 0.034)];
        head.leaf(a, b, v(0, 0, 1), 0.026, 0xb8485a, 0xb8485a, 0.3);
      }
      studs(head, onFrill, 9, 0.1, dark, light);
      // A club of spikes at the end of the tail.
      for (const t of [0.06, 0.2, 0.34, 0.5]) {
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.11 - t * 0.06, lean: 0.8, thick: 0.6 },
          () => 0.09 - t * 0.06,
          bone,
          light,
        );
      }
      const end = tubes.tail.centre(0.9);
      tailAt(1).add(new IcosahedronGeometry(0.075, 1).translate(end.x, end.y, end.z), dark);
      for (const [x, y, z] of [
        [-1, 0.3, 0],
        [0, 1, 0],
        [-0.3, 0.2, 1],
        [-0.3, 0.2, -1],
      ] as const) {
        tailAt(1).spike(end, end.clone().add(v(x, y, z).setLength(0.15)), 0.075, bone, light, 4);
      }
    },
  );

export const triceratopses = [
  {
    name: 'Classic',
    note: 'Closest to today’s: blue-grey, with stripes and staring eyes painted on its frill.',
    build: classic,
  },
  {
    name: 'Mossback',
    note: 'So old that moss, mushrooms and flowers grow on it, like on the map’s rocks.',
    build: mossback,
  },
  {
    name: 'Sunset',
    note: 'Brick red with a teal frill, a crown of long spikes and a big nose horn.',
    build: sunset,
  },
  {
    name: 'Bone tank',
    note: 'Purple under plates of bone, with a broken horn, scars and a spiked tail club.',
    build: tank,
  },
];
