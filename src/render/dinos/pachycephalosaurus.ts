import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { type Sculpt, v } from './sculpt';
import { both, type Parts, type Shape, theropod } from './theropod';
import { headlong, hop, pickAFight, ramMarch } from './walks';

const { PI, cos, sin } = Math;

/** Stocky and on two legs, with a short face under a high dome of bone. */
const shape: Shape = {
  headScale: 1.34,
  body: [
    [-0.29, 0.58, 0.1, 0.1],
    [-0.17, 0.58, 0.185, 0.185],
    [0.02, 0.575, 0.215, 0.21],
    [0.17, 0.62, 0.19, 0.18],
    [0.3, 0.7, 0.11, 0.11],
  ],
  neck: [
    [0.19, 0.65, 0.135, 0.125],
    [0.29, 0.75, 0.11, 0.105],
    [0.35, 0.85, 0.1, 0.095],
    [0.38, 0.95, 0.09, 0.085],
  ],
  skull: [
    [0.28, 0.96, 0.08, 0.085],
    [0.37, 0.99, 0.12, 0.125],
    [0.49, 0.97, 0.108, 0.112],
    [0.6, 0.93, 0.08, 0.08],
    [0.69, 0.9, 0.042, 0.045],
  ],
  jaw: [
    [0.37, 0.89, 0.035, 0.085],
    [0.5, 0.86, 0.035, 0.07],
    [0.64, 0.855, 0.018, 0.038],
  ],
  jawAt: [0.39, 0.9],
  tail: [
    [-0.22, 0.58, 0.13, 0.125],
    [-0.42, 0.59, 0.09, 0.085],
    [-0.68, 0.61, 0.052, 0.05],
    [-0.94, 0.64, 0.012, 0.012],
  ],
  hip: [-0.04, 0.52, 0.14],
  thigh: [0.26, 0.13],
  shin: [0.27, 0.064],
  ankle: [-0.13, 0.17],
  stand: 0.09,
  arm: { at: [0.24, 0.57, 0.145], size: 1.15 },
  eye: { at: [0.5, 0.985, 0.096], radius: 0.05 },
  teeth: 0,
};

interface Dome {
  /** The colour of the head around it. */
  readonly skin: number;
  readonly high: number;
  readonly color: number;
  readonly knob: number;
  readonly knobTip: number;
  /** How long the spikes around it are, where 1 is a knob. */
  readonly spikes?: number;
}

const DOME = v(0.41, 1.015, 0);
/** A place on the dome: how far down from its top, and around it, where 0 is ahead. */
const onDome = (high: number, down: number, turn: number, raise = 0) =>
  DOME.clone().add(
    v(
      (0.168 + raise) * sin(down) * cos(turn),
      (high + raise) * cos(down),
      (0.137 + raise) * sin(down) * sin(turn),
    ),
  );

/** The dome, with a crown of knobs around its foot and more on the snout. */
function dome(head: Sculpt, { skin, high, color, knob, knobTip, spikes = 1 }: Dome): void {
  // The skin reaches up to where the bone begins.
  const edges = [0, 0.26, 0.52, 0.78, 1.04, 1.24, 1.5, 1.75];
  edges.slice(1).forEach((until, i) => {
    ring(head, high, edges[i] ?? 0, until, i > 4 ? skin : color, 0);
  });
  for (let i = 0; i < 11; i++) {
    const turn = PI + (i - 5) * 0.42;
    const from = onDome(high, 1.38, turn, -0.012);
    const long = 0.05 * (1 + (spikes - 1) * cos((i - 5) / 3.6) ** 2);
    const out = v(cos(turn), 0.25 * spikes, sin(turn)).setLength(long);
    head.spike(from, from.clone().add(out), 0.056, knob, knobTip, 5);
  }
  for (const side of both) {
    for (const [x, y, z] of [
      [0.6, 0.995, 0.05],
      [0.655, 0.955, 0.03],
    ] as const) {
      const from = v(x, y, side * z);
      head.spike(from, from.clone().add(v(0.012, 0.045, side * 0.012)), 0.04, knob, knobTip, 4);
    }
  }
}

/** A ring painted around the dome. */
function ring(
  head: Sculpt,
  high: number,
  from: number,
  until: number,
  color: number,
  raise = 0.007,
): void {
  const at = (down: number, i: number) => {
    const turn = (i / 14) * 2 * PI;
    return onDome(high, down, turn, raise);
  };
  for (let i = 0; i < 14; i++) {
    const [a, b, c, d] = [at(from, i), at(from, i + 1), at(until, i), at(until, i + 1)];
    const out = a.clone().add(d).multiplyScalar(0.5).sub(DOME);
    head.tri(a, b, c, color, out).tri(b, c, d, color, out);
  }
}

function stripes({ body, tailAt, tubes }: Parts, color: number, reach: number): void {
  [0.16, 0.32, 0.48, 0.64, 0.8].forEach((t, i) => {
    tubes.body.stripe(body, t, 0.07, i % 2 ? reach : reach * 0.75, color);
  });
  for (const t of [0.1, 0.24, 0.4, 0.56, 0.72, 0.87])
    tubes.tail.stripe(tailAt(t), t, 0.06 - t * 0.02, 2, color);
}

/** Ivory: plum, with a polished dome of ivory in a crown of knobs. */
const ivory = () =>
  theropod(
    shape,
    {
      back: 0x5a2f63,
      side: 0x8d4f8f,
      belly: 0xf6dcc4,
      leg: 0x79437d,
      foot: 0x40224a,
      claw: 0xffefcf,
    },
    { iris: 0xffc93f, lid: 0x5a2f63, angry: 0.35 },
    (parts) => {
      const { body, head, thighs, tubes } = parts;
      dome(head, {
        skin: 0x5a2f63,
        high: 0.185,
        color: 0xf6e7c1,
        knob: 0xe3b562,
        knobTip: 0xfff4d6,
      });
      stripes(parts, 0x452250, 1.4);
      for (const side of both) {
        tubes.skull.line(head, 0.3, 0.95, side * 1.75, 0.045, 0xf6dcc4);
        for (const t of [0.24, 0.4, 0.56, 0.72])
          tubes.body.spot(body, t, side * 1.35, 0.026, 0xe3b562);
        for (const thigh of thighs) {
          for (const t of [0.26, 0.46])
            tubes.thigh.stripe(thigh, t, 0.036, 0.75, 0x452250, side * 1.5);
        }
      }
    },
  );

/** Brawler: brick red, with a cracked dome in war paint and spikes at the back of its head. */
const brawler = () =>
  theropod(
    {
      ...shape,
      body: shape.body.map(([x, y, h, w]) => [x, y, h, w * (x > 0.1 ? 1.12 : 1)] as const),
      arm: { at: [0.24, 0.57, 0.16], size: 1.35 },
    },
    {
      back: 0x7c241f,
      side: 0xb93d2b,
      belly: 0xf3cf9c,
      leg: 0x9f3226,
      foot: 0x3b1c1c,
      claw: 0xf6e6c4,
    },
    { iris: 0xf7f06a, cat: true, lid: 0x4a1414, angry: 0.55 },
    (parts) => {
      const { body, neck, head, thighs, tubes } = parts;
      const [dark, white] = [0x3b1c1c, 0xfff1d6];
      const high = 0.172;
      dome(head, {
        skin: 0x7c241f,
        high,
        color: 0xcfc3ae,
        knob: dark,
        knobTip: 0xf6e6c4,
        spikes: 2.7,
      });
      // War paint: a blue band over the dome.
      ring(head, high, 0.8, 1.06, 0x2f8fb0);
      // Cracks from many fights.
      for (const [turn, bend] of [
        [0.3, 0.5],
        [2.3, -0.6],
        [-1.6, 0.5],
      ] as const) {
        const points = [0.08, 0.3, 0.5, 0.74].map((down, i) =>
          onDome(high, down, turn + (i % 2 ? bend : 0) * 0.8, 0.004),
        );
        for (let i = 0; i < 3; i++) {
          const [a, b] = [points[i], points[i + 1]];
          if (a && b) head.leaf(a, b, v(-sin(turn), 0, cos(turn)), 0.02, 0x54443c);
        }
      }
      tubes.body.line(body, 0.04, 0.98, 0, 0.16, dark);
      for (const side of both) {
        // Three scars on its side.
        for (const t of [0.44, 0.52, 0.6])
          tubes.body.stripe(body, t, 0.024, 0.34, white, side * 1.35);
        tubes.skull.line(head, 0.45, 0.95, side * 1.5, 0.045, 0x2f8fb0);
        for (const thigh of thighs) {
          tubes.thigh.stripe(thigh, 0.34, 0.05, 1.1, 0x2f8fb0, side * 1.5);
          tubes.thigh.stripe(thigh, 0.5, 0.025, 1, white, side * 1.5);
        }
      }
      tubes.neck.crest(
        neck,
        { from: 0.1, until: 0.75, count: 4, width: 0.07, lean: 0.2, thick: 0.6 },
        () => 0.065,
        dark,
        0xf6e6c4,
      );
      tubes.body.crest(
        body,
        { from: 0.1, until: 0.88, count: 6, width: 0.08, lean: 0.6, thick: 0.6 },
        () => 0.055,
        dark,
        0xf6e6c4,
      );
    },
  );

/** Bullseye: teal and bouncy, with a dome painted like a target. */
const bullseye = () =>
  theropod(
    { ...shape, headScale: 1.42, eye: { at: [0.5, 0.985, 0.096], radius: 0.056 } },
    {
      back: 0x15727c,
      side: 0x27a8a4,
      belly: 0xfff0c9,
      leg: 0x1f8f92,
      foot: 0x124a58,
      claw: 0xfff3d6,
    },
    { iris: 0xffa63d, lid: 0x15727c, angry: 0.1 },
    (parts) => {
      const { body, head, thighs, tailAt, tubes } = parts;
      const high = 0.2;
      dome(head, { skin: 0x15727c, high, color: 0xff7a2e, knob: 0xffd05a, knobTip: 0xfff3d6 });
      // Rings around the point that it hits with.
      ring(head, high, 0, 0.26, 0xfff3d6);
      ring(head, high, 0.5, 0.78, 0xfff3d6);
      ring(head, high, 1.0, 1.2, 0xfff3d6);
      for (const side of both) {
        for (const [t, a, r] of [
          [0.18, 0.6, 0.036],
          [0.32, 1.15, 0.03],
          [0.44, 0.55, 0.042],
          [0.58, 1.1, 0.034],
          [0.7, 0.55, 0.036],
          [0.84, 1.05, 0.028],
        ] as const) {
          tubes.body.spot(body, t, side * a, r * 1.4, 0x115864);
          tubes.body.spot(body, t, side * a, r, 0xff9a3d, 0.013);
        }
        for (const thigh of thighs) tubes.thigh.spot(thigh, 0.34, side * 1.4, 0.04, 0xff9a3d);
      }
      for (const t of [0.14, 0.32, 0.5, 0.68, 0.85])
        tubes.tail.stripe(tailAt(t), t, 0.06, 2.6, 0xff9a3d);
    },
  );

const pachycephalosaurus = {
  scale: 0.86,
  charge: headlong,
  defeats: [dizzyFaint(0.3), skid(0.31), topple(0.42)],
  halfWidth: 0.22,
  healthBar: { width: 0.7, above: 1.35 },
  raid: { favorite: 'posts', carriesOff: false },
} as const;

export const pachycephalosaurusLooks: DinoLooks = [
  { ...pachycephalosaurus, name: 'Brawler', build: brawler, walk: pickAFight },
  { ...pachycephalosaurus, name: 'Ivory', build: ivory, walk: ramMarch },
  { ...pachycephalosaurus, name: 'Bullseye', build: bullseye, walk: hop },
];
