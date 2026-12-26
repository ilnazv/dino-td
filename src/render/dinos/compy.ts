import { backflip, dizzyFaint, poof } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { hop, nosyWaddle, scurry } from './walks';

export const compyShape: Shape = {
  headScale: 1.1,
  body: [
    [-0.25, 0.49, 0.07, 0.07],
    [-0.14, 0.5, 0.135, 0.13],
    [0.02, 0.5, 0.165, 0.155],
    [0.15, 0.545, 0.135, 0.125],
    [0.24, 0.61, 0.08, 0.075],
  ],
  neck: [
    [0.16, 0.58, 0.095, 0.085],
    [0.24, 0.69, 0.068, 0.062],
    [0.28, 0.8, 0.058, 0.054],
    [0.3, 0.9, 0.06, 0.055],
  ],
  skull: [
    [0.2, 0.93, 0.07, 0.07],
    [0.28, 0.97, 0.13, 0.125],
    [0.4, 0.965, 0.115, 0.11],
    [0.52, 0.93, 0.068, 0.07],
    [0.63, 0.912, 0.036, 0.04],
  ],
  jaw: [
    [0.3, 0.88, 0.03, 0.075],
    [0.45, 0.868, 0.034, 0.064],
    [0.6, 0.872, 0.018, 0.034],
  ],
  jawAt: [0.33, 0.885],
  tail: [
    [-0.19, 0.5, 0.095, 0.09],
    [-0.38, 0.53, 0.06, 0.058],
    [-0.6, 0.59, 0.038, 0.036],
    [-0.88, 0.68, 0.01, 0.01],
  ],
  hip: [-0.04, 0.44, 0.11],
  thigh: [0.2, 0.085],
  shin: [0.22, 0.034],
  ankle: [-0.1, 0.13],
  stand: 0.08,
  arm: { at: [0.18, 0.53, 0.1], size: 0.85 },
  eye: { at: [0.37, 0.995, 0.09], radius: 0.06 },
  teeth: 4,
};

/** Sunny: yellow, with tiger stripes. */
const sunny = () =>
  theropod(
    compyShape,
    {
      back: 0xe39b24,
      side: 0xf4c93c,
      belly: 0xfdf0c0,
      leg: 0xeab531,
      foot: 0x9a5c22,
      claw: 0x4a2f1c,
    },
    { iris: 0xffffff, lid: 0xe39b24 },
    ({ body, neck, head, tailAt, thighs, tubes }) => {
      const dark = 0x8a4a1a;
      [0.22, 0.4, 0.58, 0.76].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.06, 1.25 + 0.25 * (i % 2), dark);
      });
      for (const t of [0.35, 0.62]) tubes.neck.stripe(neck, t, 0.05, 1.2, dark);
      for (const t of [0.12, 0.26, 0.42, 0.56, 0.72, 0.84]) {
        tubes.tail.stripe(tailAt(t), t, 0.06 - t * 0.02, 1.7, dark);
      }
      tubes.skull.stripe(head, 0.2, 0.06, 0.9, dark);
      for (const side of both) {
        tubes.skull.spot(head, 0.5, side * 1.75, 0.024, 0xf07f4f);
        for (const t of [0.3, 0.5]) {
          for (const thigh of thighs) tubes.thigh.stripe(thigh, t, 0.03, 0.6, dark, side * 1.4);
        }
      }
      tubes.skull.crest(
        head,
        { from: 0.12, until: 0.34, count: 3, width: 0.05, lean: 0.9 },
        (s) => 0.1 - 0.04 * s,
        0xe0562c,
        0xf58a3c,
      );
    },
  );

/** Jungle chick: fluffy white and teal feathers, little wings and an orange beak. */
const jungleChick = () =>
  theropod(
    { ...compyShape, teeth: 0, arm: { ...compyShape.arm, size: 0.7 } },
    {
      back: 0xf6e7c4,
      side: 0xfff4d8,
      belly: 0xffffff,
      leg: 0xf39a35,
      foot: 0xe2741f,
      claw: 0x6b3418,
    },
    { iris: 0x2b2024 },
    ({ body, neck, head, jaw, arms, thighs, tailAt, tubes }) => {
      const colors = [0xfff1cf, 0xf7dca4, 0x57bfb5, 0xffe7b8];
      // Rows of short feathers all over.
      for (let row = 0; row < 7; row++) {
        for (let k = -3; k <= 3; k++) {
          const [t, a] = [0.12 + row * 0.125, k * 0.56 + (row % 2) * 0.28];
          const from = tubes.body.at(t, a, -0.012);
          const back = tubes.body.along(t).multiplyScalar(-0.13);
          const to = from.clone().add(back).addScaledVector(tubes.body.out(t, a), 0.045);
          const wide = tubes.body.along(t).cross(tubes.body.out(t, a));
          body.leaf(from, to, wide, 0.105, colors[(row * 3 + k + 9) % 4] ?? 0, 0xffffff, 0.2);
        }
      }
      for (let i = 0; i < 12; i++) {
        const [t, a] = [0.12 + (i % 3) * 0.26, (Math.floor(i / 3) - 1.5) * 0.95];
        const from = tubes.neck.at(t, a, -0.005);
        const to = from
          .clone()
          .add(v(-0.03, -0.11, 0))
          .addScaledVector(tubes.neck.out(t, a), 0.05);
        neck.leaf(
          from,
          to,
          v(0, 0, 1)
            .cross(tubes.neck.out(t, a))
            .add(v(0, 0, 0.3)),
          0.08,
          0x57bfb5,
          0x8fe0cf,
        );
      }
      // A tuft on the head, a fan on the tail and small wings.
      for (let i = -2; i <= 2; i++) {
        const from = v(0.27, 1.07, i * 0.018);
        head.leaf(
          from,
          v(0.14 - 0.02 * Math.abs(i), 1.26 - 0.035 * Math.abs(i), i * 0.07),
          v(1, 0, 0),
          0.06,
          0x2f9c99,
          0xff8b5a,
        );
      }
      for (let i = 0; i < 9; i++) {
        const t = 0.4 + 0.075 * Math.floor(i / 2);
        const side = i % 2 === 0 ? 1 : -1;
        const from = tubes.tail.centre(t);
        const to = from.clone().add(v(-0.2, 0.05, side * (i === 8 ? 0 : 0.15)));
        tailAt(t).leaf(
          from,
          to,
          v(0, 0.1, 1),
          0.09,
          i % 4 < 2 ? 0x57bfb5 : 0x2f9c99,
          0xff8b5a,
          0.15,
        );
      }
      both.forEach((side, i) => {
        for (let k = 0; k < 4; k++) {
          const from = v(0.2 - 0.01 * k, 0.5 - k * 0.015, side * 0.125);
          const to = from.clone().add(v(-0.12 + k * 0.05, -0.13 - 0.01 * k, side * 0.06));
          arms[i]?.leaf(from, to, v(1, 0, 0), 0.07, k % 2 ? 0x57bfb5 : 0x2f9c99, 0xff8b5a, 0.2);
        }
        for (let k = 0; k < 5; k++) {
          const from = tubes.thigh.at(0.3, side * (0.4 + k * 0.5), -0.01);
          thighs[i]?.leaf(
            from,
            from.clone().add(v(-0.03, -0.12, side * 0.02)),
            v(1, 0, side * 0.4),
            0.08,
            0xffe7b8,
            0xffffff,
          );
        }
        tubes.skull.spot(head, 0.42, side * 1.85, 0.03, 0xff9a7a);
      });
      // An orange beak.
      tubes.skull.thicker(0.004).skin(head, 0xf39a35, { from: 0.68, until: 1, steps: 2 });
      tubes.skull.stripe(head, 0.68, 0.03, 2.3, 0xe2741f);
      tubes.jaw.thicker(0.004).skin(jaw, 0xe2741f, { from: 0.5, until: 1, steps: 2 });
    },
  );

/** Gecko: turquoise with orange spots, and one bright frill from head to tail. */
const gecko = () =>
  theropod(
    {
      ...compyShape,
      eye: { at: [0.36, 1.03, 0.092], radius: 0.066 },
      neck: compyShape.neck.map(([x, y, h, w]) => [x, y, h * 0.92, w * 0.92] as const),
    },
    {
      back: 0x1f8fa0,
      side: 0x35c0bd,
      belly: 0xd8f5dc,
      leg: 0x27a5ab,
      foot: 0x15606f,
      claw: 0xf2e6c4,
    },
    { iris: 0xffd23f, cat: true, lid: 0x1f8fa0 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const [orange, rim] = [0xff8a2b, 0x145f73];
      const spots = [
        [0.24, 0.75, 0.03],
        [0.36, 1.3, 0.024],
        [0.44, 0.7, 0.034],
        [0.56, 1.25, 0.028],
        [0.66, 0.7, 0.028],
        [0.76, 1.2, 0.022],
      ] as const;
      for (const side of both) {
        for (const [t, a, r] of spots) {
          tubes.body.spot(body, t, side * a, r * 1.5, rim);
          tubes.body.spot(body, t, side * a, r, orange, 0.013);
        }
        for (const t of [0.14, 0.27, 0.4, 0.53, 0.68]) {
          tubes.tail.spot(tailAt(t), t, side * 1, 0.026 - t * 0.014, orange);
        }
        tubes.neck.spot(neck, 0.4, side * 1.2, 0.02, orange);
        tubes.neck.spot(neck, 0.65, side * 1, 0.016, orange);
        tubes.skull.line(head, 0.42, 0.95, side * 1.5, 0.022, rim);
        for (const thigh of thighs) tubes.thigh.spot(thigh, 0.36, side * 1.4, 0.026, orange);
      }
      // One frill from the head to the tail, orange at the edge.
      const fin = (s: number) => 0.045 + 0.075 * Math.sin(Math.PI * s);
      tubes.skull.crest(
        head,
        { from: 0.08, until: 0.34, count: 4, width: 0.07, lean: 0.5, thick: 0.2 },
        () => 0.1,
        0xe8552f,
        0xffc23f,
      );
      tubes.neck.crest(
        neck,
        { from: 0.2, until: 0.85, count: 5, width: 0.07, lean: -0.3, thick: 0.2 },
        () => 0.08,
        0xe8552f,
        0xffc23f,
      );
      tubes.body.crest(
        body,
        { from: 0.1, until: 0.92, count: 8, width: 0.09, lean: 0.5, thick: 0.2 },
        fin,
        0xe8552f,
        0xffc23f,
      );
      for (const t of [0.08, 0.2, 0.36, 0.5]) {
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.07, lean: 0.6, thick: 0.2 },
          () => 0.08 - t * 0.07,
          0xe8552f,
          0xffc23f,
        );
      }
    },
  );

/** Bandit: coral red with a dark mask, big ears and a ringed tail held high. */
const bandit = () =>
  theropod(
    {
      ...compyShape,
      skull: compyShape.skull.map(
        ([x, y, h, w], i) => [x, y, h * (i < 3 ? 1.05 : 1), w * 1.06] as const,
      ),
      tail: [
        [-0.19, 0.5, 0.095, 0.09],
        [-0.38, 0.56, 0.072, 0.07],
        [-0.6, 0.68, 0.066, 0.064],
        [-0.82, 0.84, 0.03, 0.03],
      ],
    },
    {
      back: 0xb93a4f,
      side: 0xe5606a,
      belly: 0xffe3cf,
      leg: 0xcf4c5b,
      foot: 0x3a2438,
      claw: 0xf5e2c0,
    },
    { iris: 0xc8f25a },
    ({ body, neck, head, arms, tailAt, tubes }) => {
      const [dark, cream] = [0x3a2438, 0xffe3cf];
      const rings = tubes.tail.thicker(0.004);
      for (let i = 0; i < 7; i++) {
        const from = 0.2 + i * 0.115;
        rings.skin(tailAt(from), i % 2 ? cream : dark, {
          from,
          until: Math.min(1, from + 0.115),
          steps: 1,
          sides: 8,
        });
      }
      for (const side of both) {
        // A mask around the eyes, with a light line above it.
        tubes.skull.spot(head, 0.38, side * 1.12, 0.085, dark);
        tubes.skull.line(head, 0.36, 0.92, side * 1.2, 0.05, dark);
        tubes.skull.line(head, 0.14, 0.66, side * 0.45, 0.03, cream);
        tubes.body.line(body, 0.15, 0.9, side * 0.5, 0.035, cream);
        tubes.neck.line(neck, 0.05, 0.95, side * 0.6, 0.028, cream);
        // Big ears of skin.
        head.leaf(
          v(0.27, 1.03, side * 0.07),
          v(0.15, 1.2, side * 0.17),
          v(1, 0.5, 0),
          0.11,
          dark,
          0xe5606a,
          0.2,
        );
      }
      tubes.body.line(body, 0.08, 0.95, 0, 0.07, dark);
      // Gloves.
      both.forEach((side, i) => {
        arms[i]?.leaf(
          v(0.17, 0.435, side * 0.117),
          v(0.29, 0.42, side * 0.117),
          v(0, 1, 0),
          0.06,
          dark,
          dark,
          1,
        );
      });
    },
  );

const compy = {
  scale: 0.52,
  defeats: [backflip(0.42, 0.5), dizzyFaint(0.25), poof],
  halfWidth: 0.17,
  healthBar: { width: 0.4, above: 0.7 },
  raid: { favorite: 'food', carriesOff: true },
} as const;

export const compyLooks: DinoLooks = [
  { ...compy, name: 'Sunny', build: sunny, walk: scurry },
  { ...compy, name: 'Jungle chick', scale: 0.54, build: jungleChick, walk: hop },
  { ...compy, name: 'Gecko', build: gecko, walk: nosyWaddle },
  { ...compy, name: 'Bandit', build: bandit, walk: scurry },
];
