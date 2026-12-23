import { bellyUp, bowOut, topple } from './defeats';
import { disc, horned, studs } from './horned';
import type { DinoLooks } from './look';
import { both } from './theropod';
import { heavyPlod } from './walks';

/** Classic: blue-grey, with eyes painted on its frill. */
const classic = () =>
  horned(
    {
      back: 0x3f6f93,
      side: 0x6a9cbb,
      belly: 0xefe6cc,
      leg: 0x568aaa,
      foot: 0x35556e,
      claw: 0xf5ecd4,
    },
    { radius: 0.44, bands: [0x6a9cbb, 0xf3a43a, 0xd9563a], under: 0x3f6f93 },
    { brow: 1, nose: 1, color: 0xefdfb8, tip: 0xfffaf0 },
    { iris: 0xffd55a, lid: 0x3f6f93, angry: 0.2 },
    ({ body, head, thighs, tailAt, tubes, onFrill }) => {
      const dark = 0x2c5373;
      [0.2, 0.36, 0.52, 0.68, 0.84].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.08, i % 2 ? 1.6 : 1.2, dark);
      });
      for (const t of [0.15, 0.32, 0.55, 0.74]) tubes.tail.stripe(tailAt(t), t, 0.06, 1.7, dark);
      // Eyes painted on the frill, to scare.
      for (const side of both) {
        disc(head, onFrill, side * 0.62, 0.62, 0.1, 0xfff1d0, 0.03);
        disc(head, onFrill, side * 0.62, 0.62, 0.066, 0x2f7fa6, 0.036);
        disc(head, onFrill, side * 0.62, 0.62, 0.032, 0x1b2430, 0.042);
        disc(head, onFrill, side * 1.45, 0.66, 0.055, 0xfff1d0, 0.03);
        for (const thigh of thighs) tubes.leg.stripe(thigh, 0.45, 0.045, 0.8, dark, side * 1.5);
      }
      studs(head, onFrill, 11, 0.075, 0xefdfb8, 0xfffaf0);
      tubes.body.crest(
        body,
        { from: 0.14, until: 0.86, count: 7, width: 0.1, lean: 0.4, thick: 0.6 },
        () => 0.05,
        0xefdfb8,
        0xfffaf0,
      );
    },
  );

const triceratops = {
  scale: 1.08,
  defeats: [bowOut, bellyUp, topple(0.6)],
  halfWidth: 0.29,
  healthBar: { width: 1.1, above: 1.4 },
  raid: { favorite: 'huts', carriesOff: false },
} as const;

export const triceratopsLooks: DinoLooks = [
  { ...triceratops, name: 'Classic', build: classic, walk: heavyPlod },
];
