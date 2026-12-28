import { CylinderGeometry } from 'three';
import { rand } from '../noise';
import { topple } from './defeats';
import { type FourLeggedParts, type FourLeggedShape, fourLegged } from './fourLegged';
import type { DinoLooks, Joint } from './look';
import { Sculpt, Tube, v } from './sculpt';
import { both } from './theropod';
import { ponderous, rearing } from './walks';

const { PI, abs, cos, sin } = Math;

/** The colours of the cliffs, which run through its hide too. */
const [DEEP, RED, CLAY, SAND] = [0x7c4030, 0xb5663e, 0xd08a58, 0xe0a870];
const DARK = 0x4c2a24;
const LAYERS = [0xa4583a, CLAY, RED, SAND] as const;

/** Slabs of cliff on its back, from the back to the front. The rules have as many. */
const SLABS = 5;

/** A long-neck with a deep chest and legs like pillars. */
const shape: FourLeggedShape = {
  body: [
    [-0.56, 0.78, 0.12, 0.13],
    [-0.4, 0.84, 0.23, 0.24],
    [-0.12, 0.88, 0.285, 0.295],
    [0.16, 0.88, 0.26, 0.27],
    [0.36, 0.89, 0.19, 0.19],
    [0.46, 0.92, 0.14, 0.14],
  ],
  neck: [
    [0.34, 0.92, 0.18, 0.17],
    [0.54, 1.06, 0.13, 0.12],
    [0.7, 1.26, 0.1, 0.095],
    [0.82, 1.48, 0.085, 0.08],
    [0.95, 1.64, 0.08, 0.075],
  ],
  tail: [
    [-0.48, 0.8, 0.17, 0.17],
    [-0.8, 0.68, 0.1, 0.1],
    [-1.15, 0.52, 0.055, 0.055],
    [-1.65, 0.44, 0.012, 0.012],
  ],
  skull: [
    [0.88, 1.63, 0.075, 0.08],
    [0.96, 1.67, 0.11, 0.105],
    [1.07, 1.64, 0.09, 0.085],
    [1.19, 1.59, 0.065, 0.075],
    [1.25, 1.57, 0.03, 0.05],
  ],
  jaw: [
    [0.94, 1.57, 0.03, 0.08],
    [1.08, 1.545, 0.03, 0.065],
    [1.2, 1.53, 0.016, 0.045],
  ],
  jawAt: [0.95, 1.58],
  eye: { at: [1.04, 1.69, 0.07], radius: 0.036 },
  headScale: 1.25,
  rear: { hip: [-0.34, 0.76, 0.2], long: 1.72, thick: 1.45 },
  front: { hip: [0.24, 0.78, 0.19], long: 1.77, thick: 1.4 },
  middle: 0.85,
};

/** A piece of layered cliff with dry grass on top, and a conifer or tufts of long grass. */
function slab(i: number): Joint {
  const to = new Sculpt();
  const { x, y: skin, z } = new Tube(shape.body).at(0.16 + i * 0.165, (i % 2 ? 1 : -1) * 0.18);
  const radius = 0.2 - abs(i - 2) * 0.018;
  let y = skin - 0.03;
  for (let k = 0; k < 3 + (i % 2); k++) {
    const high = 0.065 + 0.015 * rand(i, k, 3);
    const wide = radius * (1 - k * 0.12) * (0.93 + 0.14 * rand(i, k, 4));
    const layer = new CylinderGeometry(wide * 0.95, wide, high, 7).rotateY(i + k * 0.3);
    to.add(layer.translate(x, y + high / 2, z), LAYERS[(k + i) % LAYERS.length] ?? RED);
    y += high;
  }
  const top = new CylinderGeometry(radius * 0.62, radius * 0.7, 0.03, 7).rotateY(i);
  to.add(top.translate(x, y + 0.012, z), 0xdcb862);
  if (i % 2 === 0) {
    to.add(new CylinderGeometry(0.008, 0.016, 0.14, 5).translate(x, y + 0.08, z), 0x80543a);
    for (let k = 0; k < 3; k++) {
      const boughs = new CylinderGeometry(0.004, 0.085 - k * 0.02, 0.09, 6);
      to.add(boughs.translate(x, y + 0.13 + k * 0.055, z), k % 2 ? 0x4b8455 : 0x346b48);
    }
  } else {
    for (let k = 0; k < 7; k++) {
      const [ahead, aside] = [cos(k * 0.9), sin(k * 0.9)];
      const tip = v(x + ahead * 0.07, y + 0.13, z + aside * 0.07);
      to.leaf(v(x, y, z), tip, v(-aside, 0, ahead), 0.02, 0xd9a945, 0xf6e29a, 0.5);
    }
  }
  const middle = [x, skin + 0.1, z] as const;
  return { pivot: middle, shape: to.build(middle) };
}

function dress({ body, neck, head, thighs, tailAt, tubes }: FourLeggedParts): void {
  for (const side of both) {
    // Its hide is layered like the cliffs that it came from.
    for (const [angle, color] of [
      [1, CLAY],
      [1.45, DEEP],
      [1.85, SAND],
    ] as const) {
      tubes.body.line(body, 0.03, 0.98, side * angle, 0.055, color);
      tubes.neck.line(neck, 0.02, 0.98, side * angle, 0.035, color);
    }
    head.spike(v(0.96, 1.75, side * 0.05), v(0.88, 1.87, side * 0.09), 0.06, RED, SAND);
    head.spike(v(1.16, 1.655, side * 0.035), v(1.2, 1.75, side * 0.05), 0.045, RED, SAND, 4);
    head.spike(v(1, 1.56, side * 0.08), v(0.93, 1.46, side * 0.13), 0.05, RED, SAND, 4);
    // Heavy brows.
    const [from, to] = [v(0.98, 1.77, side * 0.1), v(1.17, 1.685, side * 0.075)];
    head.leaf(from, to, v(0, 0.3, 1), 0.075, DARK, DEEP, 0.4, 0.5);
    tubes.skull.line(head, 0.35, 0.8, side * 1.7, 0.03, DARK);
  }
  for (let i = 0; i < 9; i++) {
    const from = tubes.neck.at(0.08 + i * 0.1, 0, -0.02);
    const to = from.clone().add(v(-0.07, 0.11 - i * 0.005, 0));
    neck.spike(from, to, 0.1 - i * 0.004, RED, SAND, 4);
  }
  for (const t of [0.06, 0.16, 0.26, 0.38, 0.48, 0.6]) {
    const from = tubes.tail.at(t, 0, -0.02);
    const to = from.clone().add(v(-0.06, 0.13 - t * 0.12, 0));
    tailAt(t).spike(from, to, 0.11 - t * 0.08, RED, SAND, 4);
  }
  for (const t of [0.2, 0.42, 0.6, 0.75]) tubes.tail.stripe(tailAt(t), t, 0.05, 1.8, DEEP);
  for (const thigh of thighs)
    for (const t of [0.35, 0.6]) tubes.leg.stripe(thigh, t, 0.04, 0.63 * PI, DEEP, 1.5);
}

export const thunderfootLooks: DinoLooks = [
  {
    name: 'Thunderfoot',
    scale: 2.15,
    build: () =>
      fourLegged(
        shape,
        { back: DEEP, side: 0xa9634a, belly: 0xe4bd8c, leg: 0x8f5040, foot: DARK, claw: 0xe8d2a8 },
        { iris: 0xffc83a, lid: 0x3a1c1a, angry: 0.75 },
        dress,
        Array.from({ length: SLABS }, (_, i) => slab(i)),
      ),
    walk: ponderous,
    // The front leg that the camera sees.
    stomp: { stance: rearing, leg: 1, up: 0.5 },
    defeats: [topple(0.95)],
    halfWidth: 0.34,
    healthBar: { width: 1.5, above: 4.4 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
