import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { bowOut, dizzyFaint, skid } from './defeats';
import { type FourLeggedShape, fourLegged } from './fourLegged';
import type { Build, DinoLooks } from './look';
import { v } from './sculpt';
import { both } from './theropod';
import { clubbing, lowAmble } from './walks';

/** Low and as wide as a table, with a heavy club at the end of its tail. */
const shape: FourLeggedShape = {
  body: [
    [-0.52, 0.42, 0.12, 0.16],
    [-0.38, 0.47, 0.2, 0.31],
    [-0.12, 0.49, 0.235, 0.385],
    [0.14, 0.48, 0.22, 0.36],
    [0.34, 0.45, 0.16, 0.24],
    [0.44, 0.43, 0.11, 0.15],
  ],
  boxy: 0.8,
  neck: [
    [0.34, 0.44, 0.13, 0.16],
    [0.44, 0.43, 0.11, 0.14],
    [0.54, 0.43, 0.09, 0.12],
  ],
  tail: [
    [-0.46, 0.43, 0.13, 0.17],
    [-0.7, 0.4, 0.075, 0.085],
    [-0.95, 0.4, 0.05, 0.055],
    [-1.18, 0.42, 0.045, 0.045],
  ],
  skull: [
    [0.48, 0.44, 0.08, 0.1],
    [0.56, 0.46, 0.12, 0.145],
    [0.68, 0.44, 0.1, 0.12],
    [0.8, 0.4, 0.07, 0.075],
    [0.85, 0.39, 0.035, 0.05],
  ],
  jaw: [
    [0.54, 0.36, 0.035, 0.1],
    [0.68, 0.34, 0.03, 0.075],
    [0.8, 0.335, 0.016, 0.04],
  ],
  jawAt: [0.54, 0.37],
  eye: { at: [0.66, 0.49, 0.095], radius: 0.042 },
  headScale: 1.25,
  rear: { hip: [-0.3, 0.36, 0.25], long: 0.82, thick: 1.1 },
  front: { hip: [0.22, 0.35, 0.24], long: 0.8, thick: 1.05 },
  middle: 0.45,
  nose: 0x6b4a38,
};

const ARMOR = [0xe0b888, 0xcf9f6c, 0xf0d2a4] as const;
const [HORN, TIP, PAINT] = [0xcf9f6c, 0xfff0d0, 0x2f9fa8];

/** Redrock: brown as the cliffs, under rows of pale knobs, with blue war paint on its cheeks. */
const redrock = (): Build =>
  fourLegged(
    shape,
    {
      back: 0x8a5236,
      side: 0xb5764a,
      belly: 0xf0d2a0,
      leg: 0x9c6040,
      foot: 0x553426,
      claw: 0xf0dcb4,
    },
    { iris: 0xffc83a, lid: 0x6b3e2a, angry: 0.35 },
    ({ body, neck, head, tailAt, tubes }) => {
      for (let row = 0; row < 7; row++) {
        for (let k = -2; k <= 2; k++) {
          const { x, y, z } = tubes.body.at(0.1 + row * 0.125, k * 0.42 + (row % 2 ? 0.1 : -0.1));
          const knob = new CylinderGeometry(0.03, 0.082, 0.07, 6).translate(x, y + 0.015, z);
          body.add(knob, ARMOR[(row + k + 5) % 3] ?? HORN);
        }
      }
      for (const side of both) {
        // Spikes along its flanks, its neck and its tail.
        for (let i = 0; i < 6; i++) {
          const from = tubes.body.at(0.12 + i * 0.145, side * 1.6, -0.03);
          const out = v(-0.06, 0, side * (0.17 + 0.05 * Math.sin(i)));
          body.spike(from, from.clone().add(out), 0.13, HORN, TIP);
        }
        neck.spike(v(0.44, 0.5, side * 0.1), v(0.38, 0.64, side * 0.2), 0.09, HORN, TIP);
        head.spike(v(0.52, 0.5, side * 0.11), v(0.42, 0.58, side * 0.24), 0.08, HORN, TIP);
        for (const t of [0.08, 0.2, 0.36, 0.5]) {
          const from = tubes.tail.at(t, side * 1.3, -0.02);
          tailAt(t).spike(from, from.clone().add(v(-0.05, 0.02, side * 0.12)), 0.08, HORN, TIP, 4);
        }
        tubes.skull.line(head, 0.35, 0.8, side * 1.4, 0.05, PAINT);
      }
      const { x, y } = tubes.tail.centre(0.97);
      const club = tailAt(1);
      const lump = (radius: number, dx: number, z: number, color: number) =>
        club.add(
          new IcosahedronGeometry(radius, 1).scale(1.1, 0.75, 1).translate(x + dx, y, z),
          color,
        );
      lump(0.13, -0.1, 0, 0x8f5a3e);
      for (const side of both) {
        lump(0.15, 0, side * 0.11, 0x7a4a34);
        club.spike(v(x, y, side * 0.2), v(x - 0.03, y + 0.05, side * 0.34), 0.1, 0xe0b888, TIP);
      }
    },
  );

export const ankylosaurusLooks: DinoLooks = [
  {
    name: 'Redrock',
    scale: 1.2,
    build: redrock,
    walk: lowAmble,
    swing: clubbing,
    defeats: [bowOut, dizzyFaint(0.2), skid(0.2)],
    halfWidth: 0.28,
    healthBar: { width: 0.95, above: 1.3 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
