import { compyShape } from './compy';
import { backflip, dizzyFaint, skid } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { dazed, digging, sniffingTrot } from './walks';

/** Small and stocky, with the arms of a mole and a blunt beak. */
const shape: Shape = {
  ...compyShape,
  headScale: 1.3,
  body: compyShape.body.map(([x, y, h, w]) => [x, y - 0.02, h * 1.25, w * 1.3]),
  arm: { ...compyShape.arm, size: 2 },
  teeth: 0,
};

/** Digger: brown as the earth, with the pale stripes of a badger, and claws like shovels. */
const digger = () =>
  theropod(
    shape,
    {
      back: 0x8a4f2a,
      side: 0xc98a4c,
      belly: 0xffe9c0,
      leg: 0xb5743c,
      foot: 0x5a3420,
      claw: 0xfff0d0,
    },
    { iris: 0x8fe0d0, lid: 0x6b3a20 },
    ({ body, neck, head, arms, tailAt, tubes }) => {
      const [dark, pale, bone] = [0x5a3420, 0xfff0cc, 0xf0dcb4];
      both.forEach((side, i) => {
        tubes.body.line(body, 0.05, 0.95, side * 0.45, 0.045, pale);
        tubes.body.line(body, 0.05, 0.95, side * 0.95, 0.045, dark);
        tubes.skull.line(head, 0.15, 0.95, side * 0.8, 0.07, pale);
        tubes.skull.line(head, 0.3, 0.85, side * 1.35, 0.06, 0x4a2a1c);
        for (const spread of [-1, 0, 1]) {
          const from = v(0.36, 0.4, side * (0.14 + spread * 0.03));
          const tip = v(0.5, 0.33, side * (0.14 + spread * 0.06));
          arms[i]?.spike(from, tip, 0.05, bone, 0xffffff, 4);
        }
      });
      for (const t of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85])
        tubes.tail.stripe(tailAt(t), t, 0.06, 2.8, dark);
      tubes.neck.stripe(neck, 0.4, 0.07, 1.6, 0x8a4f2a);
      // Crumbs of red earth on its back.
      for (let i = 0; i < 8; i++)
        tubes.body.spot(body, 0.2 + i * 0.09, ((i * 7) % 5) * 0.16 - 0.32, 0.024, 0xe07a45);
    },
  );

export const oryctodromeusLooks: DinoLooks = [
  {
    name: 'Digger',
    scale: 0.54,
    build: digger,
    walk: sniffingTrot,
    swim: digging,
    honk: dazed,
    defeats: [skid(0.3), backflip(0.42, 0.5), dizzyFaint(0.25)],
    halfWidth: 0.19,
    healthBar: { width: 0.4, above: 0.74 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
