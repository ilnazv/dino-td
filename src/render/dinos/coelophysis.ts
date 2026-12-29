import { cracks } from './cracks';
import { backflip, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { raptorShape } from './raptor';
import type { Ring } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { pecking, prowl } from './walks';

const thinner = (rings: readonly Ring[]): Ring[] =>
  rings.map(([x, y, high, wide]) => [x, y, high * 0.8, wide * 0.8]);
/** As a raptor, but lean and hungry. */
const shape: Shape = {
  ...raptorShape,
  headScale: 1.1,
  body: thinner(raptorShape.body),
  neck: thinner(raptorShape.neck),
};

/** Ashpicker: black as cinders with glowing cracks, and the bald red neck in a collar of grey down that a vulture has. */
const ashpicker = () =>
  theropod(
    shape,
    {
      back: 0x2c2630,
      side: 0x5a4c54,
      belly: 0xe8c8b0,
      leg: 0x453a42,
      foot: 0x1c171e,
      claw: 0xffc070,
    },
    { iris: 0xff7a2a, cat: true, lid: 0x1c171e, angry: 0.35 },
    ({ body, neck, head, tailAt, tubes }) => {
      const [red, ember, ash] = [0xd8502c, 0xffb03a, 0xb8aeb4];
      cracks(body, tubes.body, [0xff6a1f, ember, 0xffe27a], { count: 9, seed: 13 });
      tubes.neck.thicker(0.004).skin(neck, red, { from: 0.36, until: 0.96, steps: 5, sides: 8 });
      // Three rows of down that stand out around the root of its neck.
      const down = [ash, 0x8a7f88, 0xd8d0d4] as const;
      for (let row = 0; row < 3; row++) {
        const t = 0.08 + 0.11 * row;
        for (let k = 0; k < 11; k++) {
          const angle = ((k + (row % 2) / 2) / 11) * 2 * Math.PI;
          const [out, along] = [tubes.neck.out(t, angle), tubes.neck.along(t)];
          const from = tubes.neck.at(t, angle, -0.015);
          const to = from.clone().addScaledVector(along, -0.12).addScaledVector(out, 0.12);
          neck.leaf(from, to, along.cross(out), 0.11, down[(row + k) % 3] ?? ash, 0xf0eaec, 0.2);
        }
      }
      tubes.skull.crest(
        head,
        { from: 0.1, until: 0.4, count: 3, width: 0.07, lean: 0.9 },
        () => 0.1,
        red,
        ember,
      );
      for (const side of both) tubes.skull.line(head, 0.35, 0.95, side * 1.3, 0.045, red);
      for (const t of [0.2, 0.4, 0.6, 0.8]) tubes.tail.stripe(tailAt(t), t, 0.07, 2.4, ash);
    },
  );

export const coelophysisLooks: DinoLooks = [
  {
    name: 'Ashpicker',
    scale: 0.6,
    build: ashpicker,
    walk: prowl,
    eat: pecking,
    defeats: [skid(0.33), backflip(0.42, 0.5), topple(0.4)],
    halfWidth: 0.17,
    healthBar: { width: 0.42, above: 0.9 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
