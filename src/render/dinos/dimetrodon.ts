import { bowOut, dizzyFaint, skid } from './defeats';
import { type FourLeggedShape, fourLegged } from './fourLegged';
import type { DinoLooks } from './look';
import { addSail } from './sail';
import { v } from './sculpt';
import { both, type Eyes, type Skin } from './theropod';
import { lowAmble } from './walks';

const { PI, sin } = Math;

/** Long and close to the ground, with a big head full of teeth. */
const shape: FourLeggedShape = {
  body: [
    [-0.5, 0.34, 0.11, 0.11],
    [-0.32, 0.36, 0.165, 0.18],
    [-0.06, 0.37, 0.18, 0.21],
    [0.18, 0.37, 0.17, 0.19],
    [0.36, 0.38, 0.13, 0.14],
  ],
  neck: [
    [0.28, 0.38, 0.14, 0.14],
    [0.4, 0.4, 0.12, 0.12],
    [0.5, 0.42, 0.11, 0.11],
  ],
  tail: [
    [-0.44, 0.34, 0.12, 0.12],
    [-0.7, 0.28, 0.075, 0.075],
    [-0.95, 0.24, 0.04, 0.04],
    [-1.2, 0.24, 0.01, 0.01],
  ],
  skull: [
    [0.44, 0.44, 0.09, 0.09],
    [0.54, 0.47, 0.13, 0.115],
    [0.7, 0.45, 0.11, 0.09],
    [0.84, 0.43, 0.09, 0.07],
    [0.9, 0.42, 0.05, 0.05],
  ],
  jaw: [
    [0.5, 0.36, 0.04, 0.09],
    [0.68, 0.335, 0.045, 0.07],
    [0.84, 0.335, 0.03, 0.05],
  ],
  jawAt: [0.52, 0.37],
  eye: { at: [0.63, 0.53, 0.08], radius: 0.045 },
  headScale: 1.2,
  rear: { hip: [-0.28, 0.29, 0.2], long: 0.68, thick: 0.95 },
  front: { hip: [0.24, 0.29, 0.19], long: 0.68, thick: 0.95 },
  middle: 0.36,
};

/** All that one look has of its own. */
interface Colors {
  readonly skin: Skin;
  readonly eyes: Eyes;
  /** Of the sail, from its back up. */
  readonly bands: readonly number[];
  readonly stripes: number;
}

const dimetrodon =
  ({ skin, eyes, bands, stripes }: Colors) =>
  () =>
    fourLegged(shape, skin, eyes, ({ body, head, neck, tailAt, tubes }) => {
      addSail(body, tubes.body, {
        bands,
        fields: 12,
        high: (along) => 0.24 + 0.62 * sin(PI * (0.08 + 0.86 * along)),
        // The skin sinks in a little between the spines.
        edge: (i) => (i % 2 ? 0.93 : 1),
        spine: [skin.back, skin.back],
      });
      for (const side of both) {
        for (const t of [0.2, 0.4, 0.6, 0.8])
          tubes.body.stripe(body, t, 0.05, 0.5, stripes, side * 1.4);
        tubes.neck.stripe(neck, 0.5, 0.05, 0.6, stripes, side * 1.3);
        for (let i = 0; i < 5; i++) {
          const from = tubes.skull.at(0.6 + i * 0.08, side * 2.2, -0.005);
          const to = from.clone().add(v(0, -0.06 + (i % 2) * 0.02, 0));
          head.spike(from, to, 0.03, 0xfff6e0, 0xfff6e0, 4);
        }
      }
      for (const t of [0.12, 0.26, 0.42, 0.58, 0.74])
        tubes.tail.stripe(tailAt(t), t, 0.05, 2, stripes);
    });

/** What is the same in every world. */
const body = {
  scale: 1.12,
  walk: lowAmble,
  defeats: [skid(0.18), bowOut, dizzyFaint(0.16)],
  halfWidth: 0.24,
  healthBar: { width: 0.85, above: 1.5 },
  raid: { favorite: 'food', carriesOff: false },
} as const;

/** The first is Emberfan: dark red, with a sail like fire. Moonfan is violet, and its sail shines from pink to pale blue. */
export const dimetrodonLooks: DinoLooks = [
  {
    ...body,
    name: 'Emberfan',
    build: dimetrodon({
      skin: {
        back: 0x4a2a30,
        side: 0x7a3f3c,
        belly: 0xffc48a,
        leg: 0x5f3236,
        foot: 0x2a1a20,
        claw: 0xffe0b0,
      },
      eyes: { iris: 0xffe14a, cat: true, lid: 0x4a2a30, angry: 0.3 },
      bands: [0x8a2a24, 0xd8431f, 0xff8a2a, 0xffc93a, 0xffec9a],
      stripes: 0xff8a2a,
    }),
  },
  {
    ...body,
    name: 'Moonfan',
    build: dimetrodon({
      skin: {
        back: 0x443a78,
        side: 0x685ca6,
        belly: 0xd8ccf4,
        leg: 0x524890,
        foot: 0x282250,
        claw: 0xe4fff8,
      },
      eyes: { iris: 0x9ffff0, cat: true, lid: 0x443a78, angry: 0.3 },
      bands: [0xa83c9c, 0xe45cc4, 0xc48cff, 0x8cc8ff, 0xc8fff6],
      stripes: 0xe88ce0,
    }),
  },
];
