import { IcosahedronGeometry } from 'three';
import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { raptorShape } from './raptor';
import { v } from './sculpt';
import { both, theropod } from './theropod';
import { aiming, swagger } from './walks';

/** Mudcrest: green as reeds, with two thin red crests side by side, and an orange bag at its throat full of mud. */
const mudcrest = () =>
  theropod(
    raptorShape,
    {
      back: 0x4f7a1f,
      side: 0x9cbc34,
      belly: 0xfbf2b8,
      leg: 0x7f9c2a,
      foot: 0x3a4a1a,
      claw: 0xfbf2d8,
    },
    { iris: 0xff5a3a, cat: true, lid: 0x4f7a1f, angry: 0.4 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const [dark, red, orange, gold] = [0x33520f, 0xe8432a, 0xff8a2f, 0xffd23f];
      for (const side of both) {
        const at = (x: number, y: number, z = 0.045) => v(x, y, side * z);
        const foot = at(0.4, 1.07);
        const edge = [
          at(0.36, 1.25, 0.075),
          at(0.47, 1.34, 0.085),
          at(0.6, 1.3, 0.08),
          at(0.72, 1.16, 0.06),
          at(0.76, 1.02, 0.03),
        ];
        edge.forEach((to, i) => {
          const from = edge[i - 1];
          if (from) {
            for (const face of both) {
              const out = v(0, 0, face * 0.012);
              const [a, b, c] = [foot, from, to].map((corner) => corner.clone().add(out));
              if (a && b && c) head.tri(a, b, c, i % 2 ? red : orange, out);
            }
          }
          if (i < 4) head.leaf(foot, to, v(0, 0, 1), 0.02, gold, gold, 1);
        });
        for (const [t, angle, size] of [
          [0.2, 0.9, 0.05],
          [0.36, 1.4, 0.035],
          [0.5, 0.8, 0.055],
          [0.66, 1.3, 0.04],
          [0.82, 0.8, 0.045],
        ] as const) {
          tubes.body.spot(body, t, side * angle, size * 1.2, dark);
          tubes.body.spot(body, t, side * angle, size * 0.65, red, 0.013);
        }
        for (const thigh of thighs) tubes.thigh.spot(thigh, 0.3, side * 1.4, 0.04, dark);
      }
      // The bag that it spits from.
      neck.add(
        new IcosahedronGeometry(0.115, 1).scale(0.9, 1.1, 1).translate(0.42, 0.76, 0),
        orange,
      );
      neck.add(
        new IcosahedronGeometry(0.085, 1).scale(1, 1.1, 1).translate(0.45, 0.74, 0),
        0xffc04a,
      );
      for (const t of [0.12, 0.26, 0.42, 0.56, 0.72, 0.86])
        tubes.tail.stripe(tailAt(t), t, 0.06, 2.2, dark);
    },
  );

export const dilophosaurusLooks: DinoLooks = [
  {
    name: 'Mudcrest',
    scale: 0.86,
    build: mudcrest,
    walk: swagger,
    honk: aiming,
    defeats: [skid(0.33), dizzyFaint(0.31), topple(0.4)],
    halfWidth: 0.2,
    healthBar: { width: 0.6, above: 1.32 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
