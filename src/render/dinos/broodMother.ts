import { addEgg } from '../eggs';
import { rand } from '../noise';
import { topple } from './defeats';
import type { DinoLooks } from './look';
import { type Ring, type Sculpt, Tube, v } from './sculpt';
import { both, type Parts, type Shape, theropod } from './theropod';
import { laying, screaming, stalk } from './walks';

const { PI, cos, sin } = Math;
const [BLACK, BONE] = [0x17131a, 0xd9c79c];
/** Its feathers, from dark to bright. */
const COAT = [0x5c1017, 0x7d1a1e, 0x40101a, 0x8f2320];
const STICKS = [0x2b2224, 0x4a3a30, 0x191417];

/** A tangle of thorny branches around eggs, on her back. */
function addNest(to: Sculpt): void {
  const [cx, cy, radius] = [-0.05, 1.02, 0.235];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 2 * PI * 3 + rand(i, 1, 41);
    const layer = Math.floor(i / 16);
    const r = radius * (0.86 + 0.09 * layer + 0.1 * rand(i, 2, 41));
    const y = cy - 0.05 + layer * 0.045 + 0.02 * rand(i, 3, 41);
    const half = 0.1 + 0.05 * rand(i, 4, 41);
    const middle = v(cx + cos(a) * r, y, sin(a) * r);
    const along = v(-sin(a), (rand(i, 5, 41) - 0.35) * 0.7, cos(a)).normalize();
    // Some stick out like thorns.
    const out = v(cos(a), 0.5, sin(a)).multiplyScalar(i % 4 === 0 ? 0.15 : 0);
    const from = middle.clone().addScaledVector(along, -half);
    const end = middle.clone().addScaledVector(along, half).add(out);
    to.spike(from, end, 0.034, STICKS[i % STICKS.length] ?? 0, undefined, 4);
  }
  addEgg(to, [cx, cy + 0.09, 0], radius * 0.4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 2 * PI + 0.4;
    const out = radius * 0.56;
    addEgg(to, [cx + cos(a) * out, cy + 0.045, sin(a) * out], radius * 0.36);
  }
}

interface Shag {
  /** The part of its length that is covered. */
  readonly from?: number;
  readonly until?: number;
  readonly rows: number;
  /** How far down the sides they go, in radians. */
  readonly reach: number;
  readonly long: number;
  readonly wide: number;
  readonly seed: number;
}

/** Feathers in a row on each side of the middle. */
const ACROSS = 3;

/** Rows of ragged feathers over the upper side of a part. */
function shag(
  to: Sculpt,
  tube: Tube,
  colors: readonly number[],
  tip: number,
  { from = 0.05, until = 0.95, rows, reach, long, wide, seed }: Shag,
): void {
  for (let row = 0; row < rows; row++) {
    const t = from + ((until - from) * row) / Math.max(1, rows - 1);
    for (let k = -ACROSS; k <= ACROSS; k++) {
      const a = ((k + (row % 2 ? 0.5 : 0)) / (ACROSS + 0.5)) * reach;
      const out = tube.out(t, a);
      const along = tube.along(t);
      const start = tube.at(t, a, -0.015);
      const length = long * (0.75 + 0.5 * rand(row, k + 9, seed));
      const end = start
        .clone()
        .addScaledVector(along, -length)
        .addScaledVector(out, length * (0.22 + 0.2 * rand(k + 9, row, seed)))
        .add(v(0, -0.03 * Math.abs(sin(a)), 0));
      const color = colors[(row * 3 + k + 20) % colors.length] ?? 0;
      to.leaf(start, end, along.clone().cross(out), wide, color, tip, 0.2, 0.45);
    }
  }
}

function shagThighs({ thighs, tubes }: Parts): void {
  both.forEach((side, i) => {
    for (let k = 0; k < 9; k++) {
      const from = tubes.thigh.at(
        0.08 + Math.floor(k / 3) * 0.2,
        side * (0.7 + (k % 3) * 0.8),
        -0.01,
      );
      (thighs[i] as Sculpt).leaf(
        from,
        from.clone().add(v(-0.05, -0.2, side * 0.035)),
        v(1, 0, 0.2),
        0.11,
        COAT[k % COAT.length] ?? 0,
        BLACK,
        0.3,
      );
    }
  });
}

/** Much bigger than the others, on long legs, with a hooked beak and a short tail. */
const shape: Shape = {
  headScale: 1.3,
  body: [
    [-0.33, 0.7, 0.13, 0.12],
    [-0.18, 0.72, 0.23, 0.19],
    [0.02, 0.72, 0.265, 0.22],
    [0.19, 0.77, 0.22, 0.18],
    [0.3, 0.85, 0.13, 0.115],
  ],
  neck: [
    [0.21, 0.83, 0.15, 0.13],
    [0.33, 0.97, 0.11, 0.095],
    [0.38, 1.13, 0.088, 0.078],
    [0.42, 1.27, 0.085, 0.08],
  ],
  skull: [
    [0.32, 1.28, 0.085, 0.085],
    [0.42, 1.31, 0.135, 0.125],
    [0.55, 1.3, 0.13, 0.1],
    [0.68, 1.27, 0.105, 0.065],
    [0.79, 1.22, 0.07, 0.04],
    [0.85, 1.14, 0.02, 0.016],
  ],
  jaw: [
    [0.42, 1.2, 0.045, 0.085],
    [0.55, 1.165, 0.045, 0.066],
    [0.66, 1.15, 0.035, 0.044],
    [0.74, 1.15, 0.012, 0.022],
  ],
  jawAt: [0.45, 1.21],
  tail: [
    [-0.25, 0.71, 0.16, 0.14],
    [-0.45, 0.73, 0.1, 0.085],
    [-0.68, 0.78, 0.06, 0.05],
    [-0.88, 0.84, 0.015, 0.015],
  ],
  hip: [-0.05, 0.64, 0.16],
  thigh: [0.3, 0.155],
  shin: [0.36, 0.062],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.24, 0.74, 0.15], size: 1.3 },
  eye: { at: [0.5, 1.345, 0.095], radius: 0.05 },
  teeth: 0,
};

/** Bonebeak: a giant ground bird, blood red and black, with a hooked beak and a helmet of bone. */
const bonebeak = () =>
  theropod(
    shape,
    {
      back: 0x5c1017,
      side: 0x7d1a1e,
      belly: 0x2a1a1f,
      leg: 0x3a3235,
      foot: 0x201b1f,
      claw: 0x0f0c10,
    },
    { iris: 0xffd21f, lid: 0x14090c, angry: 0.55 },
    (parts) => {
      const { body, neck, head, jaw, arms, tailAt, tubes } = parts;
      tubes.skull.thicker(0.007).skin(head, BONE, { from: 0.5, until: 1, steps: 5 });
      tubes.jaw.thicker(0.006).skin(jaw, 0xa8946c, { from: 0.35, until: 1, steps: 3, sides: 8 });
      // The helmet: a tall blade of bone.
      const blade: Ring[] = [
        [0.66, 1.37, 0.02, 0.03],
        [0.54, 1.47, 0.075, 0.036],
        [0.4, 1.53, 0.1, 0.034],
        [0.24, 1.52, 0.06, 0.024],
        [0.12, 1.49, 0.01, 0.01],
      ];
      new Tube(blade, { backwards: true }).skin(
        head,
        (t) => (t > 0.75 ? 0x4a3a30 : t > 0.45 ? 0x8f7a56 : BONE),
        { steps: 9, sides: 8 },
      );
      shag(body, tubes.body, COAT, BLACK, { rows: 8, reach: 2.2, long: 0.21, wide: 0.12, seed: 1 });
      shag(neck, tubes.neck, [BLACK, 0x241c25], 0x5c1017, {
        from: 0.08,
        until: 0.7,
        rows: 6,
        reach: 2.8,
        long: 0.17,
        wide: 0.09,
        seed: 3,
      });
      shagThighs(parts);
      // Ragged black wings.
      both.forEach((side, i) => {
        for (let k = 0; k < 10; k++) {
          const from = v(0.27 + k * 0.012, 0.74 - k * 0.013, side * 0.18);
          const to = from
            .clone()
            .add(v(-0.52 + k * 0.045, -0.02 - k * 0.04, side * (0.15 + 0.03 * (k % 2))));
          (arms[i] as Sculpt).leaf(
            from,
            to,
            v(0.3, 1, 0),
            0.1,
            k % 2 ? BLACK : 0x40101a,
            k % 3 ? BLACK : 0x8f2320,
            0.2,
          );
        }
      });
      for (let i = 0; i < 16; i++) {
        const side = i % 2 ? 1 : -1;
        const t = 0.4 + Math.floor(i / 2) * 0.08;
        const from = tubes.tail.centre(Math.min(1, t));
        tailAt(t).leaf(
          from,
          from.clone().add(v(-0.34, 0.1, side * (0.26 - i * 0.012))),
          v(0, 0, 1),
          0.12,
          BLACK,
          i % 4 < 2 ? 0x8f2320 : BLACK,
          0.14,
        );
      }
      addNest(body);
    },
  );

export const broodMotherLooks: DinoLooks = [
  {
    name: 'Bonebeak',
    scale: 2,
    build: bonebeak,
    walk: stalk,
    honk: screaming,
    lay: laying,
    defeats: [topple(0.55)],
    halfWidth: 0.34,
    healthBar: { width: 1.8, above: 3.2 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
