import { coat } from './coat';
import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { raptorShape } from './raptor';
import { v } from './sculpt';
import { both, theropod } from './theropod';
import { breathingIn, stately } from './walks';

const DARK = 0x233f6a;
const ICE = 0x6fd0f0;
const PALE = 0xf4feff;

/** Frostcrest: blue, with a collar of pale feathers and a crown of ice across its head. */
const frostcrest = () =>
  theropod(
    { ...raptorShape, body: raptorShape.body.map(([x, y, h, w]) => [x, y, h * 1.1, w * 1.12]) },
    {
      back: 0x2f5f9a,
      side: 0x6fa6d6,
      belly: 0xf2f9ff,
      leg: 0x4f86bc,
      foot: DARK,
      claw: 0xf2f9ff,
    },
    { iris: 0xffffff, lid: 0x2f5f9a, angry: 0.4 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      const feathers = { colors: [0x8fbfe6, 0xb9daf2, 0x6fa6d6, 0xdcedfa], tip: 0xffffff };
      coat(neck, tubes.neck, feathers, { rows: 6, reach: 2.6, long: 0.17 });
      coat(body, tubes.body, feathers, { from: 0.4, rows: 6, reach: 1.7, long: 0.16, seed: 4 });
      for (let i = -3; i <= 3; i++) {
        const away = Math.abs(i);
        const from = v(0.5 - away * 0.012, 1.07, i * 0.032);
        head.spike(from, v(0.44, 1.34 - away * 0.035, i * 0.085), 0.075, ICE, PALE, 4);
      }
      for (const side of both) {
        for (const t of [0.2, 0.4, 0.6]) tubes.body.stripe(body, t, 0.06, 0.7, DARK, side * 1.2);
        for (const thigh of thighs) tubes.thigh.stripe(thigh, 0.4, 0.04, 0.8, DARK, side * 1.5);
      }
      for (const t of [0.1, 0.24, 0.4, 0.55, 0.72]) {
        tubes.tail.stripe(tailAt(t), t, 0.06, 2, DARK);
        const spike = { from: t + 0.05, count: 1, width: 0.06, lean: 0.5 };
        tubes.tail.crest(tailAt(t), spike, () => 0.13 - t * 0.1, ICE, PALE);
      }
    },
  );

export const cryolophosaurusLooks: DinoLooks = [
  {
    name: 'Frostcrest',
    scale: 0.95,
    build: frostcrest,
    walk: stately,
    honk: breathingIn,
    defeats: [topple(0.4), skid(0.33), dizzyFaint(0.31)],
    halfWidth: 0.2,
    healthBar: { width: 0.7, above: 1.45 },
    raid: { favorite: 'posts', carriesOff: false },
  },
];
