import { Color } from 'three';
import { rand } from '../noise';
import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { type Sculpt, v } from './sculpt';
import { both, type Parts, type Shape, theropod } from './theropod';
import { headlong, hop, pickAFight, ramMarch } from './walks';

const { PI, cos, sin } = Math;

/** Stocky and on two legs, with a short face under a high bald scalp. */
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

interface Scalp {
  /** The colours of the head around it: on top and at the sides. */
  readonly back: number;
  readonly side: number;
  readonly high: number;
  /** The bare skin half way up, and at the very top. */
  readonly bare: number;
  readonly top: number;
  readonly bump: number;
}

const DOME = v(0.41, 1.0, 0);
/** A place on the scalp: how far down from its top, and around it, where 0 is ahead. */
const onDome = (high: number, down: number, turn: number, raise = 0) => {
  // Its foot runs out into the brow and the neck, so that no edge shows.
  const foot = 1 + 0.1 * Math.max(0, down - 1.1);
  return DOME.clone().add(
    v(
      (0.163 * foot + raise) * sin(down) * cos(turn),
      (high + raise) * cos(down),
      (0.133 * foot + raise) * sin(down) * sin(turn),
    ),
  );
};
const mix = (a: number, b: number, share: number) =>
  new Color(a).lerp(new Color(b), Math.min(1, Math.max(0, share))).getHex();
const soft = (from: number, until: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (until - from)));
  return t * t * (3 - 2 * t);
};

/** A high bald scalp that grows out of the head: its skin gets barer towards the top. */
function scalp(head: Sculpt, { back, side, high, bare, top, bump }: Scalp): void {
  const [rings, around] = [11, 18];
  const color = (down: number, turn: number) => {
    const skin = mix(back, side, soft(0.9, 1.7, down) * sin(turn) ** 2);
    // The line where the bare skin begins is lower in front, and never quite even.
    const line = down - 0.1 * cos(turn) + 0.06 * sin(turn * 3 + 1);
    return mix(mix(top, bare, soft(0.05, 0.62, line)), skin, soft(0.5, 1.22, line));
  };
  // Every other ring is turned half a step, so that no even bands show.
  const at = (r: number, i: number) => {
    const turn = ((i + (r % 2) / 2) / around) * 2 * PI;
    return { p: onDome(high, (r / rings) * 1.85, turn), down: (r / rings) * 1.85, turn };
  };
  type Corner = ReturnType<typeof at>;
  const face = (a: Corner, b: Corner, c: Corner, seed: number) => {
    const middle = a.p.clone().add(b.p).add(c.p).divideScalar(3);
    const down = (a.down + b.down + c.down) / 3 + (rand(seed, 1, 5) - 0.5) * 0.13;
    head.tri(a.p, b.p, c.p, color(down, (a.turn + b.turn + c.turn) / 3), middle.sub(DOME));
  };
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < around; i++) {
      const o = r % 2;
      face(at(r, i), at(r, i + 1), at(r + 1, i + o), r * 99 + i);
      face(at(r + 1, i), at(r + 1, i + 1), at(r, i + 1 - o), r * 99 + i + 50);
    }
  }
  // Small bumps, scattered low at the back and coloured like the skin they grow from.
  for (let i = 0; i < 9; i++) {
    const turn = PI + (i - 4) * 0.36;
    const down = i % 2 ? 1.62 : 1.4;
    const from = onDome(high, down, turn, -0.012);
    const long = i % 2 ? 0.05 : 0.038;
    const to = from.clone().add(v(cos(turn), 0.35, sin(turn)).setLength(long));
    head.spike(from, to, 0.05, mix(back, bump, 0.25), mix(back, bump, 0.8), 5);
  }
  for (const s of both) {
    for (const [x, y, z] of [
      [0.6, 0.995, 0.05],
      [0.655, 0.955, 0.03],
    ] as const) {
      const from = v(x, y, s * z);
      const to = from.clone().add(v(0.012, 0.035, s * 0.012));
      head.spike(from, to, 0.04, mix(back, bump, 0.3), mix(back, bump, 0.8), 4);
    }
  }
}

/** A thin mark on the scalp, from one place to another. */
function mark(
  head: Sculpt,
  high: number,
  color: number,
  [down, turn]: readonly [number, number],
  [down2, turn2]: readonly [number, number],
): void {
  const [a, b] = [onDome(high, down, turn, 0.004), onDome(high, down2, turn2, 0.004)];
  const out = a.clone().add(b).multiplyScalar(0.5).sub(DOME);
  head.leaf(a, b, out.cross(b.clone().sub(a)), 0.016, color);
}

function stripes({ body, tailAt, tubes }: Parts, color: number, reach: number): void {
  [0.16, 0.32, 0.48, 0.64, 0.8].forEach((t, i) => {
    tubes.body.stripe(body, t, 0.07, i % 2 ? reach : reach * 0.75, color);
  });
  for (const t of [0.1, 0.24, 0.4, 0.56, 0.72, 0.87])
    tubes.tail.stripe(tailAt(t), t, 0.06 - t * 0.02, 2, color);
}

/** Ivory: plum, with a bald scalp as pale as ivory. */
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
      scalp(head, {
        back: 0x5a2f63,
        side: 0x8d4f8f,
        high: 0.19,
        bare: 0xcf9fb4,
        top: 0xf6dfcf,
        bump: 0xe3b562,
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

/** Brawler: brick red, with a scarred bald scalp and war paint on its face. */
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
      const high = 0.18;
      scalp(head, {
        back: 0x7c241f,
        side: 0xb93d2b,
        high,
        bare: 0xd9835f,
        top: 0xf2c6a0,
        bump: 0xf6e6c4,
      });
      // Old scars from many fights.
      mark(head, high, 0xa8503c, [0.25, 0.9], [0.72, 0.65]);
      mark(head, high, 0xa8503c, [0.4, 1.25], [0.8, 0.95]);
      mark(head, high, 0xa8503c, [0.35, -2.2], [0.8, -1.8]);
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

/** Bullseye: teal and bouncy, with a bald scalp that glows orange, as a target does. */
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
      scalp(head, {
        back: 0x15727c,
        side: 0x27a8a4,
        high: 0.2,
        bare: 0xf0a05a,
        top: 0xffe2b0,
        bump: 0xffd05a,
      });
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
