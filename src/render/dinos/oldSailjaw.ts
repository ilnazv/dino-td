import { topple } from './defeats';
import type { DinoLooks } from './look';
import { raptorShape } from './raptor';
import { type Sculpt, type Tube, v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { roaring, stalk, swim } from './walks';

const [DARK, RUST, EMBER, GLOW] = [0x122a33, 0x7a2f2a, 0xc2502c, 0xe8923a];

/** Long and low, with the snout of a crocodile and big hands. */
const shape: Shape = {
  ...raptorShape,
  headScale: 1.35,
  body: [
    [-0.38, 0.6, 0.13, 0.12],
    [-0.2, 0.61, 0.21, 0.19],
    [0.02, 0.6, 0.235, 0.21],
    [0.2, 0.63, 0.2, 0.175],
    [0.32, 0.68, 0.13, 0.12],
  ],
  neck: [
    [0.22, 0.66, 0.16, 0.14],
    [0.36, 0.76, 0.115, 0.1],
    [0.44, 0.87, 0.095, 0.085],
    [0.47, 0.97, 0.09, 0.085],
  ],
  skull: [
    [0.35, 0.98, 0.075, 0.075],
    [0.43, 1.005, 0.1, 0.1],
    [0.56, 0.99, 0.08, 0.078],
    [0.76, 0.955, 0.048, 0.05],
    [0.96, 0.935, 0.045, 0.052],
    [1.05, 0.925, 0.025, 0.035],
  ],
  jaw: [
    [0.44, 0.915, 0.036, 0.072],
    [0.62, 0.895, 0.032, 0.056],
    [0.82, 0.885, 0.026, 0.038],
    [1, 0.875, 0.018, 0.036],
  ],
  jawAt: [0.47, 0.92],
  tail: [
    [-0.28, 0.6, 0.15, 0.13],
    [-0.56, 0.58, 0.11, 0.09],
    [-0.9, 0.56, 0.075, 0.05],
    [-1.35, 0.6, 0.015, 0.012],
  ],
  thigh: [0.26, 0.135],
  shin: [0.27, 0.07],
  arm: { at: [0.26, 0.58, 0.15], size: 2 },
  eye: { at: [0.53, 1.04, 0.074], radius: 0.05 },
  teeth: 12,
};

/** The colours of the sail from his back up, like a sunset. */
const BANDS = [0x1d3c48, RUST, EMBER, GLOW, RUST];
const SPINES = 12;

/** Skin between long spines along his back, with a torn edge. */
function addSail(to: Sculpt, tube: Tube): void {
  const at = (i: number, share: number) => {
    const along = i / SPINES;
    const high = 0.16 + 0.62 * Math.sin(Math.PI * (0.06 + 0.88 * along)) ** 0.8;
    // Some of the edge is gone.
    const torn = share === 1 ? 1 - 0.09 * (i % 2) - (i === 4 ? 0.2 : 0) : 1;
    const lean = (along - 0.5) * 0.12 * share;
    return tube.at(0.02 + 0.96 * along, 0, -0.03).add(v(lean, high * share * torn, 0));
  };
  for (let i = 0; i < SPINES; i++) {
    BANDS.forEach((color, k) => {
      const [low, high] = [k / BANDS.length, (k + 1) / BANDS.length];
      for (const side of both) {
        const out = v(0, 0, side * 0.012);
        const [a, b, c, d] = [at(i, low), at(i + 1, low), at(i, high), at(i + 1, high)].map(
          (corner) => corner.add(out),
        );
        if (a && b && c && d) to.tri(a, b, c, color, out).tri(b, c, d, color, out);
      }
    });
  }
  for (let i = 0; i <= SPINES; i++)
    to.spike(at(i, 0), at(i, 1).add(v(0, 0.03, 0)), 0.04, DARK, 0x3d2320, 4);
}

/** Sailjaw: the blue of deep water, old scars on his sides and weed that hangs from him. */
const sailjaw = () =>
  theropod(
    shape,
    {
      back: 0x1d3c48,
      side: 0x2f6470,
      belly: 0xd9cf9c,
      leg: 0x28545f,
      foot: DARK,
      claw: 0xefe6c4,
    },
    { iris: 0xff8a1f, cat: true, lid: DARK, angry: 0.5 },
    ({ body, head, thighs, tailAt, tubes }) => {
      addSail(body, tubes.body);
      for (const t of [0.05, 0.14, 0.23, 0.36, 0.46, 0.56, 0.7, 0.8, 0.9])
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.17 - t * 0.07, lean: 0.6, thick: 0.12 },
          () => 0.24 - t * 0.12,
          RUST,
          GLOW,
        );
      for (const t of [0.12, 0.28, 0.44, 0.6, 0.78]) tubes.body.stripe(body, t, 0.075, 1.5, DARK);
      for (const t of [0.1, 0.25, 0.42, 0.56, 0.72])
        tubes.tail.stripe(tailAt(t), t, 0.08, 1.9, DARK);
      for (const side of both) {
        for (let i = 0; i < 8; i++) {
          const from = tubes.body.at(0.1 + i * 0.11, side * (1.1 + 0.25 * (i % 2)), -0.01);
          const to = from.clone().add(v(-0.03, 0.03, side * 0.05));
          body.spike(from, to, 0.06, 0x3f7c86, 0x9fd0c0, 4);
        }
        // Scars, three next to each other.
        [0.35, 0.42, 0.5].forEach((t, i) => {
          tubes.body.line(body, t, t + 0.2, side * (1.5 + i * 0.16), 0.022, 0xd98a80);
        });
        tubes.skull.line(head, 0.3, 0.85, side * 1.5, 0.04, GLOW);
        head.spike(v(0.5, 1.06, side * 0.05), v(0.43, 1.17, side * 0.08), 0.055, DARK, GLOW, 4);
        for (const thigh of thighs) tubes.thigh.stripe(thigh, 0.4, 0.05, 0.9, DARK, side * 1.5);
        for (let i = 0; i < 5; i++) {
          const from = tubes.body.at(0.3 + i * 0.12, side * 0.7, 0);
          const to = from.clone().add(v(-0.03, -0.2 - 0.06 * (i % 3), side * 0.06));
          body.leaf(from, to, v(1, 0, 0), 0.05, 0x4f7a34, 0x86ad50, 0.3);
        }
      }
      tubes.skull.crest(
        head,
        { from: 0.3, until: 0.55, count: 3, width: 0.09, lean: 0.3 },
        (share) => 0.1 - 0.03 * share,
        EMBER,
        GLOW,
      );
    },
  );

export const oldSailjawLooks: DinoLooks = [
  {
    name: 'Sailjaw',
    scale: 2.05,
    build: sailjaw,
    walk: stalk,
    swim,
    honk: roaring,
    defeats: [topple(0.5)],
    halfWidth: 0.32,
    healthBar: { width: 1.8, above: 3.1 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
