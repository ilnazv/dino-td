import { IcosahedronGeometry } from 'three';
import { coat } from './coat';
import { backflip, dizzyFaint, skid } from './defeats';
import type { DinoLooks } from './look';
import { raptorShape } from './raptor';
import { Sculpt, v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { sneak } from './walks';

/** A raptor with a big head and the eyes of an owl. */
const shape: Shape = {
  ...raptorShape,
  headScale: 1.35,
  eye: { at: [0.55, 1.03, 0.08], radius: 0.078 },
  arm: { at: [0.23, 0.58, 0.12], size: 1.5 },
  teeth: 5,
};

/** Where its bag lies on its back, tied to a strap. */
const STRAP = [-0.05, 0.71, 0.03] as const;
const [LEATHER, ROPE, GOLD] = [0xd9a566, 0x8a4f2a, 0xffd23f];

/** A round bag tied with a rope, with coins that look out of it. It grows upwards from the back. */
function bag(): Sculpt {
  const [x, y, z] = STRAP;
  const to = new Sculpt();
  const ball = (dx: number, dy: number, dz: number, radius: number, color: number, flat = 1) =>
    to.add(
      new IcosahedronGeometry(radius, 1).scale(1, flat, 1).translate(x + dx, y + dy, z + dz),
      color,
    );
  ball(0, 0.15, 0, 0.19, LEATHER, 0.92);
  ball(-0.02, 0.325, 0, 0.075, ROPE, 0.5);
  ball(-0.03, 0.375, 0, 0.095, LEATHER, 0.5);
  for (const [dx, dz] of [
    [-0.09, 0.02],
    [0.03, 0.05],
    [0, -0.05],
  ] as const)
    ball(dx, 0.415, dz, 0.055, GOLD, 0.5);
  return to;
}

/** Magpie: black and violet with a green shimmer, like the bird that steals what shines, and a bag for it. */
const magpie = () => ({
  ...theropod(
    shape,
    {
      back: 0x3a2a52,
      side: 0x5c4480,
      belly: 0xd8c8ec,
      leg: 0x4a3668,
      foot: 0x251a38,
      claw: 0xf0e4ff,
    },
    { iris: 0xb8ff5a, lid: 0x251a38, angry: 0.25 },
    ({ body, neck, head, arms, tailAt, tubes }) => {
      const colors = [0x4a3668, 0x5c4480, 0x3a2a52, 0x74589c];
      const [mask, shimmer, tips] = [0x1a1228, 0x23a3a8, 0x63f0e0];
      const feathers = { colors, tip: shimmer };
      coat(body, tubes.body, feathers, { rows: 6, reach: 1.9, long: 0.13 });
      coat(neck, tubes.neck, feathers, { rows: 5, reach: 2.2, long: 0.11, wide: 0.08 });
      both.forEach((side, i) => {
        // The mask of a thief, and ears like those of an owl.
        tubes.skull.spot(head, 0.42, side * 1.25, 0.13, mask);
        const ear = v(0.4, 1.08, side * 0.07);
        const tip = ear.clone().add(v(-0.13, 0.19, side * 0.08));
        head.leaf(ear, tip, v(1, 0, 0), 0.07, 0x3a2a52, tips, 0.3);
        for (let k = 0; k < 4; k++) {
          const from = v(0.21 + k * 0.03, 0.46, side * 0.15);
          const to = v(0.05 + k * 0.03, 0.36, side * 0.26);
          arms[i]?.leaf(from, to, v(1, 0, 0), 0.07, colors[k] ?? mask, tips, 0.15);
        }
      });
      const end = tubes.tail.centre(0.86);
      for (let i = -3; i <= 3; i++) {
        const tip = end.clone().add(v(-0.24, 0.05 - Math.abs(i) * 0.01, i * 0.06));
        tailAt(1).leaf(end, tip, v(0, 0, 1), 0.07, 0x5c4480, tips, 0.15);
      }
      tubes.body.thicker(0.012).stripe(body, 0.62, 0.06, 3, 0x9a6b3e);
    },
    { sickle: true },
  ),
  bag: { pivot: STRAP, shape: bag().build(STRAP) },
});

export const troodonLooks: DinoLooks = [
  {
    name: 'Magpie',
    scale: 0.72,
    build: magpie,
    walk: sneak,
    defeats: [skid(0.33), backflip(0.45, 0.5), dizzyFaint(0.31)],
    halfWidth: 0.2,
    healthBar: { width: 0.55, above: 1.25 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
