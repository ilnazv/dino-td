import { coat } from './coat';
import { compyShape } from './compy';
import { backflip, dizzyFaint, poof } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { skip } from './walks';

/** Small, with a round head, huge eyes and a tail that is far longer than the rest of it. */
const shape: Shape = {
  ...compyShape,
  headScale: 1.45,
  eye: { at: compyShape.eye.at, radius: compyShape.eye.radius * 1.45 },
  teeth: 0,
  tail: [
    [-0.19, 0.5, 0.09, 0.085],
    [-0.6, 0.6, 0.06, 0.06],
    [-1.05, 0.75, 0.045, 0.045],
    [-1.5, 0.98, 0.03, 0.03],
    [-1.8, 1.25, 0.012, 0.012],
  ],
};

/** Will-o-wisp: pale as moonlight, with big ears and a tail with rings that ends in a flame. */
const willOWisp = () =>
  theropod(
    shape,
    {
      back: 0x7fb0d8,
      side: 0xb4dcf0,
      belly: 0xf4ffff,
      leg: 0x8fc0e0,
      foot: 0x5a7fb4,
      claw: 0xf4ffff,
    },
    { iris: 0xb58bff, lid: 0x7fb0d8 },
    ({ body, neck, head, tailAt, tubes }) => {
      const [pale, white, violet] = [0xe8d8ff, 0xf4ffff, 0xb58bff];
      coat(
        neck,
        tubes.neck,
        { colors: [0xb4dcf0, 0xd8f0fa], tip: white },
        { rows: 4, reach: 2.4, long: 0.1, wide: 0.08 },
      );
      for (const side of both) {
        [0.2, 0.38, 0.56, 0.74].forEach((t, i) => {
          tubes.body.spot(body, t, side * (i % 2 ? 0.8 : 1.35), 0.04, pale);
        });
        const ear = v(0.27, 1.02, side * 0.06);
        head.leaf(ear, v(0.1, 1.2, side * 0.17), v(1, 0.4, 0), 0.1, 0x8fc0e0, pale, 0.3);
      }
      for (let i = 0; i < 9; i++) {
        const t = 0.16 + i * 0.095;
        tubes.tail.stripe(tailAt(t), t, 0.07, 3, i % 2 ? 0x8a6bff : 0x6fe3f2);
      }
      const end = tubes.tail.centre(0.99);
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.05;
        const out = v(Math.cos(angle), 0, Math.sin(angle));
        const tip = end.clone().add(v(-0.16 + out.x * 0.08, 0.14, out.z * 0.13));
        tailAt(1).leaf(end, tip, out, 0.07, violet, white, 0.2);
      }
    },
  );

export const leaellynasauraLooks: DinoLooks = [
  {
    name: 'Will-o-wisp',
    scale: 0.68,
    build: willOWisp,
    walk: skip,
    defeats: [poof, backflip(0.6, 0.6), dizzyFaint(0.3)],
    halfWidth: 0.16,
    healthBar: { width: 0.5, above: 1.2 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
