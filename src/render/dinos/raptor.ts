import { dizzyFaint, skid, topple } from './defeats';
import type { DinoLooks } from './look';
import { both, type Shape, theropod } from './theropod';
import { huntingSprint } from './walks';

const shape: Shape = {
  headScale: 1.2,
  body: [
    [-0.3, 0.59, 0.09, 0.085],
    [-0.18, 0.59, 0.155, 0.14],
    [0, 0.575, 0.18, 0.16],
    [0.16, 0.6, 0.165, 0.145],
    [0.29, 0.66, 0.1, 0.09],
  ],
  neck: [
    [0.2, 0.63, 0.12, 0.105],
    [0.32, 0.74, 0.092, 0.08],
    [0.4, 0.86, 0.078, 0.07],
    [0.45, 0.97, 0.078, 0.072],
  ],
  skull: [
    [0.35, 0.98, 0.075, 0.075],
    [0.43, 1.01, 0.115, 0.115],
    [0.55, 1.0, 0.105, 0.1],
    [0.68, 0.965, 0.078, 0.072],
    [0.82, 0.945, 0.058, 0.055],
    [0.89, 0.935, 0.03, 0.035],
  ],
  jaw: [
    [0.44, 0.905, 0.04, 0.08],
    [0.6, 0.88, 0.04, 0.068],
    [0.76, 0.875, 0.03, 0.052],
    [0.86, 0.88, 0.016, 0.032],
  ],
  jawAt: [0.47, 0.92],
  tail: [
    [-0.23, 0.59, 0.115, 0.105],
    [-0.46, 0.61, 0.075, 0.07],
    [-0.74, 0.64, 0.045, 0.042],
    [-1.06, 0.68, 0.01, 0.01],
  ],
  hip: [-0.05, 0.52, 0.125],
  thigh: [0.26, 0.115],
  shin: [0.27, 0.055],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.23, 0.58, 0.12], size: 1.25 },
  eye: { at: [0.54, 1.035, 0.088], radius: 0.056 },
  teeth: 7,
};

/** Tiger: orange with dark stripes and red spikes. */
const tiger = () =>
  theropod(
    shape,
    {
      back: 0xc9481f,
      side: 0xee7b30,
      belly: 0xffe6bd,
      leg: 0xdf6a28,
      foot: 0x5a2a1c,
      claw: 0xf7ecd2,
    },
    { iris: 0xffd84a, cat: true, lid: 0xa8371a, angry: 0.35 },
    ({ body, neck, head, thighs, shins, tailAt, tubes }) => {
      const dark = 0x3b1a1a;
      [0.14, 0.29, 0.44, 0.59, 0.74, 0.88].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.066, i % 2 ? 1.7 : 1.3, dark);
      });
      for (const t of [0.25, 0.48, 0.7]) tubes.neck.stripe(neck, t, 0.05, 1.5, dark);
      for (const t of [0.08, 0.2, 0.31, 0.43, 0.54, 0.66, 0.77, 0.87]) {
        tubes.tail.stripe(tailAt(t), t, 0.066 - t * 0.02, 2.1, dark);
      }
      tubes.skull.stripe(head, 0.14, 0.05, 1.3, dark);
      tubes.skull.stripe(head, 0.6, 0.035, 0.9, dark);
      tubes.skull.stripe(head, 0.74, 0.03, 0.8, dark);
      for (const side of both) {
        tubes.skull.line(head, 0.05, 0.42, side * 1.9, 0.04, 0xffe6bd);
        for (const thigh of thighs) {
          for (const t of [0.22, 0.42, 0.62])
            tubes.thigh.stripe(thigh, t, 0.036, 0.75, dark, side * 1.5);
        }
        for (const shin of shins) tubes.shin.stripe(shin, 0.3, 0.03, 1.2, dark, side * 1.4);
      }
      // A mane of red spikes.
      tubes.skull.crest(
        head,
        { from: 0.06, until: 0.3, count: 3, width: 0.06, lean: 1, thick: 0.4 },
        () => 0.11,
        0x8f1f1c,
        0xd43a2a,
      );
      tubes.neck.crest(
        neck,
        { from: 0.15, until: 0.9, count: 5, width: 0.06, lean: 0.2, thick: 0.4 },
        () => 0.09,
        0x8f1f1c,
        0xd43a2a,
      );
    },
    { sickle: true },
  );

const raptor = {
  scale: 1,
  defeats: [skid(0.33), dizzyFaint(0.31), topple(0.4)],
  halfWidth: 0.2,
  healthBar: { width: 0.75, above: 1.4 },
  raid: { favorite: 'wall', carriesOff: false },
} as const;

export const raptorLooks: DinoLooks = [
  { ...raptor, name: 'Tiger', build: tiger, walk: huntingSprint },
];
