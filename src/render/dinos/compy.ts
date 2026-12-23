import { backflip, dizzyFaint, poof } from './defeats';
import type { DinoLook } from './look';
import { both, type Shape, theropod } from './theropod';
import { scurry } from './walks';

const shape: Shape = {
  headScale: 1.1,
  body: [
    [-0.25, 0.49, 0.07, 0.07],
    [-0.14, 0.5, 0.135, 0.13],
    [0.02, 0.5, 0.165, 0.155],
    [0.15, 0.545, 0.135, 0.125],
    [0.24, 0.61, 0.08, 0.075],
  ],
  neck: [
    [0.16, 0.58, 0.095, 0.085],
    [0.24, 0.69, 0.068, 0.062],
    [0.28, 0.8, 0.058, 0.054],
    [0.3, 0.9, 0.06, 0.055],
  ],
  skull: [
    [0.2, 0.93, 0.07, 0.07],
    [0.28, 0.97, 0.13, 0.125],
    [0.4, 0.965, 0.115, 0.11],
    [0.52, 0.93, 0.068, 0.07],
    [0.63, 0.912, 0.036, 0.04],
  ],
  jaw: [
    [0.3, 0.88, 0.03, 0.075],
    [0.45, 0.868, 0.034, 0.064],
    [0.6, 0.872, 0.018, 0.034],
  ],
  jawAt: [0.33, 0.885],
  tail: [
    [-0.19, 0.5, 0.095, 0.09],
    [-0.38, 0.53, 0.06, 0.058],
    [-0.6, 0.59, 0.038, 0.036],
    [-0.88, 0.68, 0.01, 0.01],
  ],
  hip: [-0.04, 0.44, 0.11],
  thigh: [0.2, 0.085],
  shin: [0.22, 0.034],
  ankle: [-0.1, 0.13],
  stand: 0.08,
  arm: { at: [0.18, 0.53, 0.1], size: 0.85 },
  eye: { at: [0.37, 0.995, 0.09], radius: 0.06 },
  teeth: 4,
};

/** Sunny: yellow, with tiger stripes. */
const sunny = () =>
  theropod(
    shape,
    {
      back: 0xe39b24,
      side: 0xf4c93c,
      belly: 0xfdf0c0,
      leg: 0xeab531,
      foot: 0x9a5c22,
      claw: 0x4a2f1c,
    },
    { iris: 0xffffff, lid: 0xe39b24 },
    ({ body, neck, head, tailAt, thighs, tubes }) => {
      const dark = 0x8a4a1a;
      [0.22, 0.4, 0.58, 0.76].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.06, 1.25 + 0.25 * (i % 2), dark);
      });
      for (const t of [0.35, 0.62]) tubes.neck.stripe(neck, t, 0.05, 1.2, dark);
      for (const t of [0.12, 0.26, 0.42, 0.56, 0.72, 0.84]) {
        tubes.tail.stripe(tailAt(t), t, 0.06 - t * 0.02, 1.7, dark);
      }
      tubes.skull.stripe(head, 0.2, 0.06, 0.9, dark);
      for (const side of both) {
        tubes.skull.spot(head, 0.5, side * 1.75, 0.024, 0xf07f4f);
        for (const t of [0.3, 0.5]) {
          for (const thigh of thighs) tubes.thigh.stripe(thigh, t, 0.03, 0.6, dark, side * 1.4);
        }
      }
      tubes.skull.crest(
        head,
        { from: 0.12, until: 0.34, count: 3, width: 0.05, lean: 0.9 },
        (s) => 0.1 - 0.04 * s,
        0xe0562c,
        0xf58a3c,
      );
    },
  );

export const compyLook: DinoLook = {
  scale: 0.74,
  build: sunny,
  walk: scurry,
  defeats: [backflip(0.42, 0.5), dizzyFaint(0.25), poof],
  halfWidth: 0.17,
  healthBar: { width: 0.5, above: 0.95 },
  raid: { favorite: 'baskets', carriesOff: true },
};
