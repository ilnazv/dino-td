import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { huntingSprint, leapingGallop, swagger } from './walks';

export const raptorShape: Shape = {
  headScale: 1.2,
  body: [
    [-0.3, 0.59, 0.09, 0.085],
    [-0.18, 0.59, 0.155, 0.14],
    [0, 0.575, 0.18, 0.16],
    [0.16, 0.6, 0.165, 0.145],
    [0.29, 0.66, 0.1, 0.09],
  ],
  neck: [
    [0.2, 0.63, 0.12, 0.105],
    [0.32, 0.74, 0.092, 0.08],
    [0.4, 0.86, 0.078, 0.07],
    [0.45, 0.97, 0.078, 0.072],
  ],
  skull: [
    [0.35, 0.98, 0.075, 0.075],
    [0.43, 1.01, 0.115, 0.115],
    [0.55, 1.0, 0.105, 0.1],
    [0.68, 0.965, 0.078, 0.072],
    [0.82, 0.945, 0.058, 0.055],
    [0.89, 0.935, 0.03, 0.035],
  ],
  jaw: [
    [0.44, 0.905, 0.04, 0.08],
    [0.6, 0.88, 0.04, 0.068],
    [0.76, 0.875, 0.03, 0.052],
    [0.86, 0.88, 0.016, 0.032],
  ],
  jawAt: [0.47, 0.92],
  tail: [
    [-0.23, 0.59, 0.115, 0.105],
    [-0.46, 0.61, 0.075, 0.07],
    [-0.74, 0.64, 0.045, 0.042],
    [-1.06, 0.68, 0.01, 0.01],
  ],
  hip: [-0.05, 0.52, 0.125],
  thigh: [0.26, 0.115],
  shin: [0.27, 0.055],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.23, 0.58, 0.12], size: 1.25 },
  eye: { at: [0.54, 1.035, 0.088], radius: 0.056 },
  teeth: 7,
};

/** Tiger: orange with dark stripes and red spikes. */
const tiger = () =>
  theropod(
    raptorShape,
    {
      back: 0xc9481f,
      side: 0xee7b30,
      belly: 0xffe6bd,
      leg: 0xdf6a28,
      foot: 0x5a2a1c,
      claw: 0xf7ecd2,
    },
    { iris: 0xffd84a, cat: true, lid: 0xa8371a, angry: 0.35 },
    ({ body, neck, head, thighs, shins, tailAt, tubes }) => {
      const dark = 0x3b1a1a;
      [0.14, 0.29, 0.44, 0.59, 0.74, 0.88].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.066, i % 2 ? 1.7 : 1.3, dark);
      });
      for (const t of [0.25, 0.48, 0.7]) tubes.neck.stripe(neck, t, 0.05, 1.5, dark);
      for (const t of [0.08, 0.2, 0.31, 0.43, 0.54, 0.66, 0.77, 0.87]) {
        tubes.tail.stripe(tailAt(t), t, 0.066 - t * 0.02, 2.1, dark);
      }
      tubes.skull.stripe(head, 0.14, 0.05, 1.3, dark);
      tubes.skull.stripe(head, 0.6, 0.035, 0.9, dark);
      tubes.skull.stripe(head, 0.74, 0.03, 0.8, dark);
      for (const side of both) {
        tubes.skull.line(head, 0.05, 0.42, side * 1.9, 0.04, 0xffe6bd);
        for (const thigh of thighs) {
          for (const t of [0.22, 0.42, 0.62])
            tubes.thigh.stripe(thigh, t, 0.036, 0.75, dark, side * 1.5);
        }
        for (const shin of shins) tubes.shin.stripe(shin, 0.3, 0.03, 1.2, dark, side * 1.4);
      }
      // A mane of red spikes.
      tubes.skull.crest(
        head,
        { from: 0.06, until: 0.3, count: 3, width: 0.06, lean: 1, thick: 0.4 },
        () => 0.11,
        0x8f1f1c,
        0xd43a2a,
      );
      tubes.neck.crest(
        neck,
        { from: 0.15, until: 0.9, count: 5, width: 0.06, lean: 0.2, thick: 0.4 },
        () => 0.09,
        0x8f1f1c,
        0xd43a2a,
      );
    },
    { sickle: true },
  );

/** Plumed hunter: teal feathers with a red crest, wings and a fan on its tail. */
const plumedHunter = () =>
  theropod(
    { ...raptorShape, teeth: 5 },
    {
      back: 0x1d6f8f,
      side: 0x2f9fb8,
      belly: 0xf3ead0,
      leg: 0xe8b13c,
      foot: 0xc98a24,
      claw: 0x2b1e1a,
    },
    { iris: 0xffb52e, lid: 0x14506e, angry: 0.3 },
    ({ body, neck, head, arms, thighs, tailAt, tubes }) => {
      const blues = [0x1d6f8f, 0x2787a4, 0x175a7c, 0x37adc0];
      for (let row = 0; row < 7; row++) {
        for (let k = -2; k <= 2; k++) {
          const [t, a] = [0.12 + row * 0.13, k * 0.52 + (row % 2) * 0.26];
          const along = tubes.body.along(t);
          const from = tubes.body.at(t, a, -0.012);
          const to = from
            .clone()
            .addScaledVector(along, -0.16)
            .addScaledVector(tubes.body.out(t, a), 0.035);
          body.leaf(
            from,
            to,
            along.cross(tubes.body.out(t, a)),
            0.105,
            blues[(row + k + 8) % 4] ?? 0,
            0x4cc3cc,
            0.18,
          );
        }
      }
      for (let i = 0; i < 15; i++) {
        const [t, a] = [0.1 + (i % 3) * 0.28, (Math.floor(i / 3) - 2) * 0.75];
        const from = tubes.neck.at(t, a, -0.008);
        const to = from
          .clone()
          .add(v(-0.07, -0.12, 0))
          .addScaledVector(tubes.neck.out(t, a), 0.04);
        const wide = tubes.neck.along(t).cross(tubes.neck.out(t, a));
        neck.leaf(from, to, wide, 0.09, blues[i % 4] ?? 0, 0x4cc3cc, 0.2);
      }
      // A red crest that stands up.
      for (let i = 0; i < 6; i++) {
        const from = tubes.skull.at(0.06 + i * 0.07, 0, -0.015);
        const to = from.clone().add(v(-0.2 + i * 0.022, 0.2 - Math.abs(i - 2.5) * 0.022, 0));
        head.leaf(from, to, v(1, 0.6, 0), 0.062, 0xc7263a, 0xffa53a, 0.35);
      }
      // Wings with three bands of colour.
      both.forEach((side, i) => {
        for (let k = 0; k < 7; k++) {
          const from = v(0.22 + k * 0.022, 0.5 - k * 0.012, side * 0.15);
          const to = from
            .clone()
            .add(v(-0.3 + k * 0.035, -0.06 - k * 0.026, side * (0.12 + k * 0.004)));
          arms[i]?.leaf(
            from,
            to,
            v(0.4, 1, 0),
            0.085,
            k % 2 ? 0x1d6f8f : 0x2787a4,
            k % 2 ? 0xf3ead0 : 0xc7263a,
            0.2,
          );
        }
        for (let k = 0; k < 7; k++) {
          const from = tubes.thigh.at(0.22 + (k % 2) * 0.2, side * (0.2 + k * 0.4), -0.01);
          thighs[i]?.leaf(
            from,
            from.clone().add(v(-0.05, -0.17, side * 0.02)),
            v(1, 0, 0.3),
            0.09,
            blues[k % 4] ?? 0,
            0x4cc3cc,
            0.3,
          );
        }
        tubes.skull.line(head, 0.34, 0.8, side * 1.35, 0.05, 0xc7263a);
        tubes.skull.line(head, 0.05, 0.5, side * 2, 0.05, 0xf3ead0);
      });
      // A fan at the end of the tail.
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        const t = 0.42 + Math.floor(i / 2) * 0.085;
        const from = tubes.tail.centre(Math.min(1, t));
        const spread = 0.16 - Math.floor(i / 2) * 0.017;
        const to = from.clone().add(v(-0.24, 0.02, side * spread));
        tailAt(t).leaf(
          from,
          to,
          v(0, 0, 1),
          0.095,
          blues[i % 4] ?? 0,
          i % 4 < 2 ? 0xc7263a : 0xf3ead0,
          0.14,
        );
      }
      for (const t of [0.12, 0.24]) tubes.tail.stripe(tailAt(t), t, 0.06, 2, 0xf3ead0);
    },
    { sickle: true },
  );

/** Night streak: indigo, with a bright turquoise streak from its eyes to its tail. */
const nightStreak = () =>
  theropod(
    {
      ...raptorShape,
      skull: raptorShape.skull.map(
        ([x, y, h, w], i) => [x + (i > 2 ? 0.03 : 0), y, h * 0.94, w * 0.95] as const,
      ),
    },
    {
      back: 0x2b2f55,
      side: 0x474f8a,
      belly: 0xb9c6e6,
      leg: 0x3a4177,
      foot: 0x20223f,
      claw: 0xe9f4ff,
    },
    { iris: 0xffe14a, cat: true, lid: 0x2b2f55, angry: 0.45 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const [glow, pale] = [0x3fe0e8, 0xaef6f2];
      for (const side of both) {
        // One bright streak from the eye to the tail.
        tubes.skull.line(head, 0.02, 0.9, side * 1.35, 0.036, glow);
        tubes.neck.line(neck, 0, 1, side * 1.15, 0.05, glow);
        tubes.body.line(body, 0.03, 1, side * 1.05, 0.06, glow);
        for (const [from, until] of [
          [0.02, 0.32],
          [0.33, 0.64],
          [0.66, 0.95],
        ] as const) {
          tubes.tail.line(tailAt(from + 0.01), from, until, side * 1.05, 0.04 - from * 0.02, glow);
        }
        for (const t of [0.24, 0.4, 0.56, 0.72]) {
          tubes.body.spot(body, t, side * 0.52, 0.024, pale);
          tubes.body.spot(body, t + 0.06, side * 1.65, 0.018, glow);
        }
        for (const thigh of thighs) {
          tubes.thigh.stripe(thigh, 0.3, 0.032, 0.6, glow, side * 1.5);
          tubes.thigh.stripe(thigh, 0.48, 0.026, 0.5, glow, side * 1.5);
        }
        // Swept-back horns over the eyes.
        head.spike(
          v(0.47, 1.08, side * 0.07),
          v(0.27, 1.17, side * 0.12),
          0.055,
          0x20223f,
          0xe9f4ff,
        );
      }
      const dark = 0x1b1d38;
      tubes.neck.crest(
        neck,
        { from: 0.15, until: 0.95, count: 5, width: 0.075, lean: 0.2, thick: 0.45 },
        () => 0.09,
        dark,
        glow,
      );
      tubes.body.crest(
        body,
        { from: 0.08, until: 0.92, count: 7, width: 0.085, lean: 0.7, thick: 0.45 },
        (s) => 0.07 + 0.05 * Math.sin(Math.PI * s),
        dark,
        glow,
      );
      for (const t of [0.08, 0.2, 0.34, 0.47, 0.6, 0.72]) {
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.07 - t * 0.03, lean: 0.8, thick: 0.45 },
          () => 0.075 - t * 0.055,
          dark,
          glow,
        );
      }
    },
    { sickle: true },
  );

/** Frilled: purple, with a collar of skin in yellow, orange and red. */
const frilled = () =>
  theropod(
    raptorShape,
    {
      back: 0x5d2f7d,
      side: 0x8a4aa8,
      belly: 0xf2d5e6,
      leg: 0x74409a,
      foot: 0x3a1f4f,
      claw: 0xfff0d0,
    },
    { iris: 0xb7f04a, cat: true, lid: 0x5d2f7d, angry: 0.3 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const [yellow, orange, red] = [0xffcf3f, 0xff8a2f, 0xd8323f];
      // A collar of skin, held open by spines, on the head so that it turns with it.
      const middle = v(0.42, 0.97, 0);
      const point = (i: number, share: number) => {
        const a = (i / 12) * 2.5 * Math.PI * 0.8 - Math.PI;
        const scallop = i % 2 === 0 ? 1 : 0.88;
        const out = 0.06 + 0.25 * share * (share > 0.9 ? scallop : 1);
        return middle
          .clone()
          .add(v(-0.03 - 0.12 * share, Math.cos(a) * out + 0.02, Math.sin(a) * out));
      };
      const rings = [0, 0.35, 0.68, 1];
      const bands = [red, orange, yellow];
      for (let i = 0; i < 12; i++) {
        for (let k = 0; k < 3; k++) {
          const [r0, r1] = [rings[k] ?? 0, rings[k + 1] ?? 1];
          const [a, b, c, d] = [point(i, r0), point(i + 1, r0), point(i, r1), point(i + 1, r1)];
          const color = bands[k] ?? 0;
          const front = v(1, 0, 0);
          const rear = v(-1, 0, 0);
          head.tri(a, b, c, color, front).tri(b, c, d, color, front);
          const shift = v(-0.012, 0, 0);
          const [e, f, g, h] = [a, b, c, d].map((p) => p.clone().add(shift)) as [
            typeof a,
            typeof a,
            typeof a,
            typeof a,
          ];
          const under = k === 2 ? 0xd07a3a : 0x8a3a6a;
          head.tri(e, f, g, under, rear).tri(f, g, h, under, rear);
        }
        if (i % 2 === 0) {
          const tip = point(i, 1.1);
          head.leaf(
            point(i, 0).add(v(0.012, 0, 0)),
            tip.add(v(0.012, 0, 0)),
            v(0, Math.sin(i), Math.cos(i)),
            0.03,
            0x5d2f7d,
            0x3a1f4f,
            1,
          );
        }
      }
      for (const side of both) {
        // Two thin crests over the snout.
        for (let i = 0; i < 4; i++) {
          const from = tubes.skull.at(0.34 + i * 0.12, side * 0.5, -0.01);
          head.leaf(
            from,
            from.clone().add(v(-0.05, 0.13 - i * 0.018, side * 0.025)),
            v(1, 0, 0),
            0.075,
            orange,
            red,
            0.25,
          );
        }
        for (const [t, a, r] of [
          [0.2, 0.8, 0.034],
          [0.34, 1.3, 0.026],
          [0.46, 0.75, 0.04],
          [0.6, 1.25, 0.03],
          [0.72, 0.8, 0.034],
          [0.86, 1.2, 0.024],
        ] as const) {
          tubes.body.spot(body, t, side * a, r * 1.45, 0x4a2168);
          tubes.body.spot(body, t, side * a, r, yellow, 0.013);
        }
        for (const t of [0.1, 0.22, 0.4, 0.52])
          tubes.tail.spot(tailAt(t), t, side * 0.95, 0.032 - t * 0.02, yellow);
        for (const thigh of thighs) {
          tubes.thigh.spot(thigh, 0.28, side * 1.3, 0.032, yellow);
          tubes.thigh.spot(thigh, 0.5, side * 1.6, 0.022, orange);
        }
      }
      for (const t of [0.7, 0.8, 0.9]) tubes.tail.stripe(tailAt(t), t, 0.045, 2.6, orange);
      tubes.neck.stripe(neck, 0.3, 0.04, 1.6, 0x4a2168);
    },
    { sickle: true },
  );

const raptor = {
  scale: 0.72,
  defeats: [skid(0.33), dizzyFaint(0.31), topple(0.4)],
  halfWidth: 0.2,
  healthBar: { width: 0.55, above: 1.05 },
  raid: { favorite: 'posts', carriesOff: false },
} as const;

export const raptorLooks: DinoLooks = [
  { ...raptor, name: 'Tiger', build: tiger, walk: huntingSprint },
  { ...raptor, name: 'Plumed hunter', build: plumedHunter, walk: leapingGallop },
  { ...raptor, name: 'Night streak', build: nightStreak, walk: swagger },
  { ...raptor, name: 'Frilled', build: frilled, walk: huntingSprint },
];
