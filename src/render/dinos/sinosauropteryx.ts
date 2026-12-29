import { coat } from './coat';
import { compyShape } from './compy';
import { backflip, poof, skid } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, theropod } from './theropod';
import { hop } from './walks';

const DOWN = [0xffffff, 0xeaf2fa, 0xf8fbff, 0xd8e6f4];
const RUST = 0xc8643a;
const SHADE = 0xb9d0e8;

/** Puffball: a ball of white down on thin legs, with a rust red back, a mask and a ringed tail. */
const puffball = () =>
  theropod(
    { ...compyShape, headScale: 1.2 },
    {
      back: 0xd8e4f0,
      side: 0xf4f8fc,
      belly: 0xffffff,
      leg: 0xc08a6a,
      foot: 0x6a4636,
      claw: 0x3a2a2a,
    },
    { iris: 0xffb03a, lid: 0xb9cce0 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const down = { colors: DOWN, tip: SHADE };
      const fluffy = { reach: 2.9, lift: 0.7 };
      coat(body, tubes.body, down, { ...fluffy, rows: 9, long: 0.2, wide: 0.12, across: 5 });
      coat(neck, tubes.neck, down, { ...fluffy, rows: 6, long: 0.15, across: 4 });
      // A dark back, so that they stand out from snow and ice.
      const saddle = { colors: [RUST, 0xa84e2e, 0xd87c4c], tip: 0x8a3e26 };
      const top = { ...fluffy, reach: 1.15, across: 2, lift: 0.8 };
      coat(body, tubes.body, saddle, { ...top, rows: 8, long: 0.22, wide: 0.13 });
      coat(neck, tubes.neck, saddle, { ...top, rows: 6, long: 0.17 });
      for (let ring = 0; ring < 9; ring++) {
        const t = 0.06 + ring * 0.105;
        const [color, tip] = ring % 2 ? [RUST, 0xe89a6a] : [0xffffff, 0xeaf2fa];
        for (let k = 0; k < 7; k++) {
          const out = tubes.tail.out(t, k * 0.9);
          const from = tubes.tail.at(t, k * 0.9, -0.01);
          const to = from
            .clone()
            .add(v(-0.1, 0, 0))
            .addScaledVector(out, 0.09);
          tailAt(t).leaf(from, to, tubes.tail.along(t).cross(out), 0.08, color, tip, 0.3);
        }
      }
      for (const side of both) {
        tubes.skull.spot(head, 0.42, side * 1.2, 0.1, RUST);
        for (const thigh of thighs) {
          for (let k = 0; k < 5; k++) {
            const from = tubes.thigh.at(0.25, side * (0.3 + k * 0.5), -0.01);
            const to = from.clone().add(v(-0.03, -0.13, side * 0.05));
            thigh.leaf(from, to, v(1, 0, 0), 0.09, DOWN[k % 4] ?? SHADE, SHADE, 0.3);
          }
        }
      }
      for (let i = -2; i <= 2; i++) {
        const [from, to] = [v(0.3, 1, i * 0.03), v(0.2, 1.15, i * 0.07)];
        head.leaf(from, to, v(0, 0, 1), 0.06, 0xffffff, RUST, 0.4);
      }
    },
  );

export const sinosauropteryxLooks: DinoLooks = [
  {
    name: 'Puffball',
    scale: 0.56,
    build: puffball,
    walk: hop,
    defeats: [poof, backflip(0.7, 0.6), skid(0.3)],
    halfWidth: 0.2,
    healthBar: { width: 0.55, above: 1.4 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
