import { bowOut, dizzyFaint, topple } from './defeats';
import type { DinoLooks } from './look';
import { both, type Shape, type Skin, theropod } from './theropod';
import { stalk, swim } from './walks';

/** Heavier and longer than a raptor, with the snout of a crocodile and big hands for fishing. */
const shape: Shape = {
  headScale: 1.2,
  body: [
    [-0.34, 0.6, 0.1, 0.1],
    [-0.2, 0.61, 0.17, 0.16],
    [0, 0.6, 0.205, 0.185],
    [0.18, 0.61, 0.185, 0.165],
    [0.32, 0.66, 0.115, 0.105],
  ],
  neck: [
    [0.22, 0.64, 0.135, 0.12],
    [0.34, 0.74, 0.105, 0.092],
    [0.42, 0.86, 0.086, 0.078],
    [0.46, 0.97, 0.08, 0.074],
  ],
  skull: [
    [0.35, 0.98, 0.075, 0.075],
    [0.43, 1.005, 0.1, 0.1],
    [0.56, 0.99, 0.08, 0.078],
    [0.76, 0.955, 0.048, 0.05],
    [0.96, 0.935, 0.045, 0.052],
    [1.05, 0.925, 0.025, 0.035],
  ],
  jaw: [
    [0.44, 0.915, 0.036, 0.072],
    [0.62, 0.895, 0.032, 0.056],
    [0.82, 0.885, 0.026, 0.038],
    [1.0, 0.875, 0.018, 0.036],
  ],
  jawAt: [0.47, 0.92],
  tail: [
    [-0.26, 0.6, 0.13, 0.12],
    [-0.5, 0.61, 0.09, 0.08],
    [-0.8, 0.64, 0.055, 0.045],
    [-1.14, 0.68, 0.012, 0.01],
  ],
  hip: [-0.05, 0.53, 0.14],
  thigh: [0.265, 0.13],
  shin: [0.275, 0.064],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.25, 0.57, 0.135], size: 1.75 },
  eye: { at: [0.53, 1.04, 0.074], radius: 0.05 },
  teeth: 10,
};

interface Design {
  readonly skin: Skin;
  readonly iris: number;
  /** The colours of its stripes, of the line along its side, and of its fin up to the tip. */
  readonly dark: number;
  readonly line: number;
  readonly fin: number;
  readonly tip: number;
}

/** Tidefin: dark teal with a golden line, and an orange fin along its back and tail that shows when it swims. */
const tidefin: Design = {
  skin: {
    back: 0x245c5c,
    side: 0x3f8f84,
    belly: 0xf2e3b4,
    leg: 0x33766e,
    foot: 0x1b3f44,
    claw: 0xf6edd0,
  },
  iris: 0xffc83a,
  dark: 0x173f46,
  line: 0xe8b84a,
  fin: 0xe0863a,
  tip: 0xffc86a,
};

/** Redfin: red as the cliffs of the highlands, with a turquoise fin like its hot springs. */
const redfin: Design = {
  skin: {
    back: 0xb3401f,
    side: 0xe8743c,
    belly: 0xfbe6bd,
    leg: 0xc9562b,
    foot: 0x521f17,
    claw: 0xfbeed2,
  },
  iris: 0x8ff0d8,
  dark: 0x5c2017,
  line: 0xf2c25a,
  fin: 0x1f9a9c,
  tip: 0x9cecdc,
};

const baryonyx = ({ skin, iris, dark, line, fin, tip }: Design) =>
  theropod(
    shape,
    skin,
    { iris, cat: true, lid: skin.back, angry: 0.3 },
    ({ body, neck, head, thighs, tailAt, tubes }) => {
      [0.16, 0.32, 0.48, 0.64, 0.8].forEach((t, i) => {
        tubes.body.stripe(body, t, 0.07, i % 2 ? 1.5 : 1.1, dark);
      });
      for (const t of [0.1, 0.24, 0.42, 0.56, 0.72, 0.85])
        tubes.tail.stripe(tailAt(t), t, 0.07 - t * 0.03, 1.8, dark);
      tubes.neck.stripe(neck, 0.4, 0.05, 1.4, dark);
      for (const side of both) {
        tubes.body.line(body, 0.05, 0.95, side * 2, 0.045, line);
        for (const thigh of thighs) tubes.thigh.stripe(thigh, 0.35, 0.04, 0.8, dark, side * 1.5);
      }
      tubes.body.crest(
        body,
        { from: 0.06, until: 0.8, count: 7, width: 0.13, lean: 0.7, thick: 0.2 },
        (share) => 0.17 - 0.09 * share,
        fin,
        tip,
      );
      for (const t of [0.1, 0.18, 0.26, 0.36, 0.44, 0.52, 0.6, 0.7, 0.78, 0.86])
        tubes.tail.crest(
          tailAt(t),
          { from: t, count: 1, width: 0.11, lean: 0.8, thick: 0.15 },
          () => 0.17 - t * 0.09,
          fin,
          tip,
        );
      tubes.skull.crest(
        head,
        { from: 0.3, until: 0.5, count: 2, width: 0.08, lean: 0.3 },
        () => 0.07,
        fin,
        tip,
      );
    },
  );

const common = {
  scale: 0.98,
  walk: stalk,
  swim,
  defeats: [topple(0.45), bowOut, dizzyFaint(0.36)],
  halfWidth: 0.24,
  healthBar: { width: 0.75, above: 1.4 },
  raid: { favorite: 'food', carriesOff: true },
} as const;

export const baryonyxLooks: DinoLooks = [
  { ...common, name: 'Tidefin', build: () => baryonyx(tidefin) },
  { ...common, name: 'Redfin', build: () => baryonyx(redfin) },
];
