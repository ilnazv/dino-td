import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { type Ring, type Sculpt, Tube, v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { honking, parade, stately, swagger } from './walks';

const { PI, cos, sin } = Math;

/** Tall, with a deep body, a heavy tail and a wide beak like a duck's. */
const shape: Shape = {
  headScale: 1.2,
  body: [
    [-0.33, 0.66, 0.11, 0.1],
    [-0.19, 0.67, 0.195, 0.165],
    [0.01, 0.66, 0.225, 0.19],
    [0.19, 0.69, 0.175, 0.15],
    [0.32, 0.76, 0.1, 0.09],
  ],
  neck: [
    [0.22, 0.72, 0.13, 0.11],
    [0.36, 0.82, 0.095, 0.082],
    [0.44, 0.95, 0.08, 0.072],
    [0.49, 1.08, 0.078, 0.072],
  ],
  skull: [
    [0.39, 1.09, 0.075, 0.075],
    [0.48, 1.12, 0.112, 0.106],
    [0.6, 1.1, 0.092, 0.085],
    [0.72, 1.055, 0.06, 0.066],
    [0.82, 1.03, 0.038, 0.082],
    [0.89, 1.01, 0.018, 0.07],
  ],
  jaw: [
    [0.48, 1.02, 0.035, 0.075],
    [0.64, 0.99, 0.03, 0.06],
    [0.8, 0.975, 0.02, 0.068],
    [0.86, 0.975, 0.01, 0.055],
  ],
  jawAt: [0.5, 1.03],
  tail: [
    [-0.25, 0.66, 0.15, 0.12],
    [-0.5, 0.65, 0.11, 0.078],
    [-0.8, 0.65, 0.075, 0.045],
    [-1.1, 0.67, 0.014, 0.012],
  ],
  hip: [-0.06, 0.6, 0.13],
  thigh: [0.3, 0.13],
  shin: [0.31, 0.062],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.24, 0.63, 0.12], size: 1.7 },
  eye: { at: [0.58, 1.135, 0.076], radius: 0.052 },
  teeth: 0,
};

const BEAK = 0x3b2b33;

/** Draws a crest that sweeps back from the forehead, and returns its shape. */
function crestOf(
  head: Sculpt,
  rings: readonly Ring[],
  paint: (t: number, angle: number) => number,
): Tube {
  const crest = new Tube(rings, { backwards: true });
  crest.skin(head, paint, { steps: 12, sides: 8 });
  return crest;
}

function beak(head: Sculpt, jaw: Sculpt, tubes: Readonly<Record<'skull' | 'jaw', Tube>>): void {
  tubes.skull.thicker(0.006).skin(head, BEAK, { from: 0.8, until: 1, steps: 3 });
  tubes.jaw.thicker(0.005).skin(jaw, BEAK, { from: 0.72, until: 1, steps: 2, sides: 8 });
}

/** Bugle: turquoise, with one long curved crest in red and cream. */
const bugle = () =>
  theropod(
    shape,
    {
      back: 0x1c7f86,
      side: 0x3fb8ae,
      belly: 0xfdf0cf,
      leg: 0x2f9c98,
      foot: 0x1b525c,
      claw: 0xf4e3bd,
    },
    { iris: 0xffc24a, lid: 0x1c7f86 },
    ({ body, neck, head, jaw, thighs, tailAt, tubes }) => {
      const [red, cream, dark] = [0xe5482f, 0xfff0cc, 0x145a66];
      beak(head, jaw, tubes);
      crestOf(
        head,
        [
          [0.64, 1.14, 0.05, 0.045],
          [0.5, 1.26, 0.066, 0.055],
          [0.32, 1.37, 0.066, 0.052],
          [0.12, 1.42, 0.062, 0.048],
          [-0.08, 1.4, 0.05, 0.042],
        ],
        (t) => (t > 0.9 || Math.floor(t * 9) % 3 === 2 ? cream : red),
      );
      for (const side of both) {
        tubes.skull.line(head, 0.1, 0.72, side * 1.5, 0.05, red);
        tubes.neck.line(neck, 0.05, 0.98, side * 1.3, 0.05, red);
        tubes.body.line(body, 0.02, 0.98, side * 1.2, 0.07, red);
        for (const [from, until] of [
          [0.01, 0.32],
          [0.32, 0.65],
        ] as const)
          tubes.tail.line(tailAt(from + 0.01), from, until, side * 1.25, 0.05, red);
        for (const thigh of thighs) tubes.thigh.stripe(thigh, 0.3, 0.04, 0.8, dark, side * 1.5);
      }
      [0.16, 0.32, 0.48, 0.64, 0.8].forEach((t) => {
        tubes.body.stripe(body, t, 0.07, 0.85, dark);
      });
      for (const t of [0.1, 0.24, 0.4, 0.55, 0.72, 0.86])
        tubes.tail.stripe(tailAt(t), t, 0.06, 1, dark);
    },
  );

/** Sailback: pink, with a bright sail of skin between its crest and its neck. */
const sailback = () =>
  theropod(
    shape,
    {
      back: 0xa82e63,
      side: 0xe0668c,
      belly: 0xfff0e0,
      leg: 0xc94c78,
      foot: 0x5d1f45,
      claw: 0xffecd0,
    },
    { iris: 0x7fe3d6, lid: 0xa82e63 },
    ({ body, neck, head, jaw, thighs, tailAt, tubes }) => {
      const [deep, gold, sky] = [0x7a1d50, 0xffc94d, 0x37b7c9];
      beak(head, jaw, tubes);
      const crest = crestOf(
        head,
        [
          [0.64, 1.14, 0.045, 0.04],
          [0.49, 1.29, 0.052, 0.044],
          [0.32, 1.42, 0.048, 0.038],
          [0.14, 1.5, 0.042, 0.034],
          [-0.04, 1.53, 0.026, 0.022],
        ],
        (t) => (t > 0.82 ? gold : deep),
      );
      // The sail hangs from the crest in bands, down to the back of the head.
      const low = (share: number) => v(0.45 - 0.3 * share, 1.1 + 0.02 * share, 0);
      const parts = 9;
      const at = (i: number, down: number) => {
        const share = i / parts;
        const scallop = down === 1 && i % 2 ? 0.06 : 0;
        return crest
          .centre(0.18 + 0.78 * share)
          .lerp(low(share), down * (1 - 0.35 * share) - scallop);
      };
      const bands = [gold, sky, gold, deep];
      for (let i = 0; i < parts; i++) {
        for (let k = 0; k < 4; k++) {
          for (const side of both) {
            const move = (p: ReturnType<typeof v>) => p.setZ(side * 0.012);
            const [a, b] = [move(at(i, k / 4)), move(at(i + 1, k / 4))];
            const [c, d] = [move(at(i, (k + 1) / 4)), move(at(i + 1, (k + 1) / 4))];
            const out = v(0, 0, side);
            const color = bands[k] ?? gold;
            head.tri(a, b, c, color, out).tri(b, c, d, color, out);
          }
        }
      }
      // A low sail along its back and tail too.
      tubes.neck.crest(
        neck,
        { from: 0.05, until: 0.7, count: 5, width: 0.13, lean: 0.3, thick: 0.18 },
        () => 0.08,
        deep,
        gold,
      );
      tubes.body.crest(
        body,
        { from: 0.04, until: 0.96, count: 9, width: 0.15, lean: 0.5, thick: 0.18 },
        (s) => 0.09 + 0.04 * sin(PI * s),
        deep,
        gold,
      );
      for (const t of [0.06, 0.16, 0.26, 0.36, 0.46, 0.56, 0.68, 0.8]) {
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.13 - t * 0.06, lean: 0.7, thick: 0.18 },
          () => 0.09 - t * 0.06,
          deep,
          gold,
        );
      }
      for (const side of both) {
        for (const [t, a, r] of [
          [0.2, 1.05, 0.036],
          [0.34, 1.4, 0.028],
          [0.46, 1, 0.042],
          [0.6, 1.4, 0.03],
          [0.74, 1, 0.034],
        ] as const)
          tubes.body.spot(body, t, side * a, r, 0xfff0e0);
        for (const t of [0.12, 0.28, 0.44])
          tubes.tail.spot(tailAt(t), t, side * 1.2, 0.03 - t * 0.02, 0xfff0e0);
        for (const thigh of thighs) {
          tubes.thigh.spot(thigh, 0.28, side * 1.4, 0.034, 0xfff0e0);
          tubes.thigh.spot(thigh, 0.48, side * 1.6, 0.024, 0xfff0e0);
        }
        tubes.skull.line(head, 0.3, 0.75, side * 1.8, 0.04, 0xfff0e0);
      }
    },
  );

/** Herald: golden brown, with a round crest like a helmet that is striped as a tent. */
const herald = () =>
  theropod(
    shape,
    {
      back: 0x8a4a1c,
      side: 0xd08a35,
      belly: 0xfff0cf,
      leg: 0xb87328,
      foot: 0x4f2c1b,
      claw: 0xf6e4bf,
    },
    { iris: 0xc7f06a, lid: 0x8a4a1c, angry: 0.15 },
    ({ body, head, jaw, thighs, tailAt, tubes }) => {
      const [blue, cream, dark] = [0x2b5fb0, 0xfff0cf, 0x5b2f16];
      beak(head, jaw, tubes);
      // A tall half disc, thickest along its foot.
      const foot = v(0.47, 1.12, 0);
      const steps = 14;
      const edge = (i: number, out: number, side: number) => {
        const a = -0.35 + (i / steps) * (PI + 0.35);
        const far = out * (0.26 + 0.05 * sin(a) + (cos(a) < 0 ? 0.05 * -cos(a) : -0.07 * cos(a)));
        return foot
          .clone()
          .add(v(cos(a) * far - 0.03 * out, sin(a) * far * 1.05, side * 0.05 * (1 - out ** 3)));
      };
      const rings = [0, 0.45, 0.78, 1];
      for (let i = 0; i < steps; i++) {
        for (let k = 0; k < 3; k++) {
          const color = k === 2 ? 0xe5482f : i % 2 ? cream : blue;
          for (const side of both) {
            const [r0, r1] = [rings[k] ?? 0, rings[k + 1] ?? 1];
            const [a, b] = [edge(i, r0, side), edge(i + 1, r0, side)];
            const [c, d] = [edge(i, r1, side), edge(i + 1, r1, side)];
            const out = v(0, 0, side);
            head.tri(a, b, c, color, out).tri(b, c, d, color, out);
          }
        }
      }
      // A short spike behind it.
      head.spike(v(0.32, 1.17, 0), v(0.12, 1.24, 0), 0.08, 0xe5482f, cream, 5);
      [0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.9].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.06, i % 2 ? 1.7 : 1.3, dark);
      });
      for (const t of [0.08, 0.2, 0.32, 0.45, 0.58, 0.72, 0.86])
        tubes.tail.stripe(tailAt(t), t, 0.055, 2, dark);
      for (const side of both) {
        tubes.skull.line(head, 0.2, 0.75, side * 1.75, 0.05, cream);
        for (const thigh of thighs) {
          for (const t of [0.22, 0.4, 0.58])
            tubes.thigh.stripe(thigh, t, 0.034, 0.8, dark, side * 1.5);
        }
      }
    },
  );

const parasaurolophus = {
  scale: 1.18,
  honk: honking,
  defeats: [topple(0.5), dizzyFaint(0.36), skid(0.38)],
  halfWidth: 0.2,
  healthBar: { width: 0.9, above: 2 },
  raid: { favorite: 'food', carriesOff: false },
} as const;

export const parasaurolophusLooks: DinoLooks = [
  { ...parasaurolophus, name: 'Bugle', build: bugle, walk: stately },
  { ...parasaurolophus, name: 'Sailback', build: sailback, walk: parade },
  { ...parasaurolophus, name: 'Herald', build: herald, walk: swagger },
];
