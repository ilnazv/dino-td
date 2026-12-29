import { IcosahedronGeometry } from 'three';
import { cracks } from './cracks';
import { burstApart } from './defeats';
import { type FourLeggedShape, fourLegged } from './fourLegged';
import type { DinoLooks } from './look';
import { type Sculpt, v } from './sculpt';
import { both, type Eyes, type Skin } from './theropod';
import { tailWhip } from './walks';

/** High hips, a small head close to the ground and a tail full of spikes. */
const shape: FourLeggedShape = {
  body: [
    [-0.54, 0.52, 0.12, 0.13],
    [-0.38, 0.58, 0.2, 0.2],
    [-0.12, 0.6, 0.25, 0.25],
    [0.12, 0.55, 0.22, 0.22],
    [0.32, 0.47, 0.15, 0.15],
    [0.42, 0.44, 0.1, 0.1],
  ],
  neck: [
    [0.3, 0.48, 0.13, 0.13],
    [0.45, 0.45, 0.1, 0.1],
    [0.56, 0.46, 0.08, 0.08],
  ],
  tail: [
    [-0.46, 0.55, 0.15, 0.15],
    [-0.7, 0.5, 0.1, 0.1],
    [-0.95, 0.48, 0.06, 0.06],
    [-1.2, 0.52, 0.015, 0.015],
  ],
  skull: [
    [0.5, 0.47, 0.065, 0.07],
    [0.58, 0.48, 0.095, 0.095],
    [0.69, 0.455, 0.075, 0.075],
    [0.8, 0.425, 0.05, 0.05],
    [0.87, 0.41, 0.025, 0.03],
  ],
  jaw: [
    [0.55, 0.412, 0.035, 0.068],
    [0.7, 0.388, 0.03, 0.052],
    [0.82, 0.383, 0.014, 0.026],
  ],
  jawAt: [0.55, 0.41],
  eye: { at: [0.655, 0.5, 0.066], radius: 0.045 },
  headScale: 1.4,
  rear: { hip: [-0.3, 0.45, 0.17], long: 1.08, thick: 1 },
  front: { hip: [0.2, 0.38, 0.155], long: 0.9, thick: 0.95 },
  middle: 0.52,
  nose: 0x2a2228,
};

/** All that one look has of its own. */
interface Colors {
  readonly skin: Skin;
  readonly eyes: Eyes;
  readonly spike: number;
  /** The points of its spikes, in turn. */
  readonly tips: readonly [number, number];
  /** The swollen sacs on its back, in turn, and the bright spot on each. */
  readonly sacs: readonly [number, number];
  readonly shine: number;
  readonly cracks: readonly [number, number];
}

const ball = (to: Sculpt, x: number, y: number, z: number, radius: number, color: number) =>
  to.add(new IcosahedronGeometry(radius, 1).translate(x, y, z), color);

const kentrosaurus =
  ({ skin, eyes, spike, tips, sacs, shine, cracks: glow }: Colors) =>
  () =>
    fourLegged(shape, skin, eyes, ({ body, neck, tailAt, tubes }) => {
      for (const side of both) {
        for (let i = 0; i < 6; i++) {
          const { x, y, z } = tubes.body.at(0.16 + i * 0.135, side * 0.75, -0.02);
          const radius = 0.075 + 0.045 * Math.sin((i / 5) * Math.PI);
          ball(body, x, y, z, radius, sacs[i % 2 ? 1 : 0]);
          ball(body, x + 0.015, y + radius * 0.5, z + side * radius * 0.35, radius * 0.6, shine);
        }
        for (let i = 0; i < 5; i++) {
          const from = tubes.body.at(0.1 + i * 0.11, side * 0.28, -0.02);
          const to = from.clone().add(v(-0.1, 0.36 - i * 0.025, side * 0.1));
          body.spike(from, to, 0.075, spike, tips[i % 2 ? 1 : 0]);
        }
        const shoulder = tubes.body.at(0.78, side * 1.3, -0.02);
        const out = v(-0.12, 0.1, side * 0.36);
        body.spike(shoulder, shoulder.clone().add(out), 0.09, spike, tips[0]);
        [0.08, 0.2, 0.36, 0.48, 0.6, 0.74, 0.88].forEach((t, i) => {
          const from = tubes.tail.at(t, side * 0.55, -0.015);
          const to = from.clone().add(v(-0.13, 0.27 - i * 0.012, side * 0.12));
          tailAt(t).spike(from, to, 0.062, spike, tips[i % 2 ? 1 : 0]);
          if (i < 3) ball(tailAt(t), from.x, from.y - 0.03, from.z * 1.3, 0.045, sacs[1]);
        });
      }
      cracks(body, tubes.body, glow, { count: 8, seed: 5, width: 0.026 });
      cracks(neck, tubes.neck, glow, { count: 4, seed: 6, width: 0.022 });
    });

/** What is the same in every world. */
const body = {
  scale: 1.08,
  walk: tailWhip,
  defeats: [burstApart],
  halfWidth: 0.26,
  healthBar: { width: 0.85, above: 1.5 },
  raid: { favorite: 'homes', carriesOff: false },
} as const;

/** The first is Powderback: black as coal, with sacs on its back that glow like embers. Sporeback is full of green spores. */
export const kentrosaurusLooks: DinoLooks = [
  {
    ...body,
    name: 'Powderback',
    build: kentrosaurus({
      skin: {
        back: 0x2e2830,
        side: 0x514650,
        belly: 0xb89a8a,
        leg: 0x413840,
        foot: 0x1f1a20,
        claw: 0xffc070,
      },
      eyes: { iris: 0xffb02e, lid: 0x2e2830, angry: 0.1 },
      spike: 0x3a313a,
      tips: [0xf0dcc0, 0xff9a3a],
      sacs: [0xffa52e, 0xff7a1f],
      shine: 0xffe27a,
      cracks: [0xff6a1f, 0xffb03a],
    }),
  },
  {
    ...body,
    name: 'Sporeback',
    build: kentrosaurus({
      skin: {
        back: 0x3e3a70,
        side: 0x625c9a,
        belly: 0xccd0ee,
        leg: 0x4c4784,
        foot: 0x25224a,
        claw: 0xe0ffd0,
      },
      eyes: { iris: 0xc8ff7a, lid: 0x3e3a70, angry: 0.1 },
      spike: 0x4a4684,
      tips: [0xe8ffd8, 0xa4f070],
      sacs: [0x8ee84a, 0x54cc6a],
      shine: 0xeaffa0,
      cracks: [0x5ad86a, 0xb4f46a],
    }),
  },
];
