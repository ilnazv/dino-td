import {
  type BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Quaternion,
  SphereGeometry,
  type Vector3,
} from 'three';
import { snowOn } from './coat';
import { cracks } from './cracks';
import { bowOut, dizzyFaint, skid } from './defeats';
import { type FourLeggedParts, type FourLeggedShape, fourLegged } from './fourLegged';
import type { Build, DinoLook, DinoLooks } from './look';
import { type Sculpt, v } from './sculpt';
import { both, type Eyes, type Skin } from './theropod';
import { clubbing, lowAmble } from './walks';

/** Low and as wide as a table, with a heavy club at the end of its tail. */
const shape: FourLeggedShape = {
  body: [
    [-0.52, 0.42, 0.12, 0.16],
    [-0.38, 0.47, 0.2, 0.31],
    [-0.12, 0.49, 0.235, 0.385],
    [0.14, 0.48, 0.22, 0.36],
    [0.34, 0.45, 0.16, 0.24],
    [0.44, 0.43, 0.11, 0.15],
  ],
  boxy: 0.8,
  neck: [
    [0.34, 0.44, 0.13, 0.16],
    [0.44, 0.43, 0.11, 0.14],
    [0.54, 0.43, 0.09, 0.12],
  ],
  tail: [
    [-0.46, 0.43, 0.13, 0.17],
    [-0.7, 0.4, 0.075, 0.085],
    [-0.95, 0.4, 0.05, 0.055],
    [-1.18, 0.42, 0.045, 0.045],
  ],
  skull: [
    [0.48, 0.44, 0.08, 0.1],
    [0.56, 0.46, 0.12, 0.145],
    [0.68, 0.44, 0.1, 0.12],
    [0.8, 0.4, 0.07, 0.075],
    [0.85, 0.39, 0.035, 0.05],
  ],
  jaw: [
    [0.54, 0.36, 0.035, 0.1],
    [0.68, 0.34, 0.03, 0.075],
    [0.8, 0.335, 0.016, 0.04],
  ],
  jawAt: [0.54, 0.37],
  eye: { at: [0.66, 0.49, 0.095], radius: 0.042 },
  headScale: 1.25,
  rear: { hip: [-0.3, 0.36, 0.25], long: 0.82, thick: 1.1 },
  front: { hip: [0.22, 0.35, 0.24], long: 0.8, thick: 1.05 },
  middle: 0.45,
};

/** The colours of one look. */
interface Armor {
  readonly skin: Skin;
  readonly eyes: Eyes;
  readonly nose: number;
  /** The knobs on its back, row by row. */
  readonly knobs: readonly number[];
  readonly horn: number;
  readonly tip: number;
  /** The lines on its cheeks. */
  readonly paint: number;
  /** The middle of its club, both sides of it, and the spikes on them. */
  readonly club: readonly [middle: number, sides: number, spikes: number];
}

/** Rows of knobs, spikes along both sides, and the club. `grow` adds what else is on its back. */
const armored = (
  { skin, eyes, nose, knobs, horn, tip, paint, club }: Armor,
  grow?: (parts: FourLeggedParts) => void,
): Build =>
  fourLegged({ ...shape, nose }, skin, eyes, (parts) => {
    const { body, neck, head, tailAt, tubes } = parts;
    for (let row = 0; row < 7; row++) {
      for (let k = -2; k <= 2; k++) {
        const { x, y, z } = tubes.body.at(0.1 + row * 0.125, k * 0.42 + (row % 2 ? 0.1 : -0.1));
        const knob = new CylinderGeometry(0.03, 0.082, 0.07, 6).translate(x, y + 0.015, z);
        body.add(knob, knobs[(row + k + 5) % knobs.length] ?? horn);
      }
    }
    for (const side of both) {
      // Spikes along its flanks, its neck and its tail.
      for (let i = 0; i < 6; i++) {
        const from = tubes.body.at(0.12 + i * 0.145, side * 1.6, -0.03);
        const out = v(-0.06, 0, side * (0.17 + 0.05 * Math.sin(i)));
        body.spike(from, from.clone().add(out), 0.13, horn, tip);
      }
      neck.spike(v(0.44, 0.5, side * 0.1), v(0.38, 0.64, side * 0.2), 0.09, horn, tip);
      head.spike(v(0.52, 0.5, side * 0.11), v(0.42, 0.58, side * 0.24), 0.08, horn, tip);
      for (const t of [0.08, 0.2, 0.36, 0.5]) {
        const from = tubes.tail.at(t, side * 1.3, -0.02);
        tailAt(t).spike(from, from.clone().add(v(-0.05, 0.02, side * 0.12)), 0.08, horn, tip, 4);
      }
      tubes.skull.line(head, 0.35, 0.8, side * 1.4, 0.05, paint);
    }
    const { x, y } = tubes.tail.centre(0.97);
    const end = tailAt(1);
    const lump = (radius: number, dx: number, z: number, color: number) =>
      end.add(
        new IcosahedronGeometry(radius, 1).scale(1.1, 0.75, 1).translate(x + dx, y, z),
        color,
      );
    lump(0.13, -0.1, 0, club[0]);
    for (const side of both) {
      lump(0.15, 0, side * 0.11, club[1]);
      end.spike(v(x, y, side * 0.2), v(x - 0.03, y + 0.05, side * 0.34), 0.1, club[2], tip);
    }
    grow?.(parts);
  });

/** Redrock: brown as the cliffs, under rows of pale knobs, with blue war paint on its cheeks. */
const redrock = (): Build =>
  armored({
    skin: {
      back: 0x8a5236,
      side: 0xb5764a,
      belly: 0xf0d2a0,
      leg: 0x9c6040,
      foot: 0x553426,
      claw: 0xf0dcb4,
    },
    eyes: { iris: 0xffc83a, lid: 0x6b3e2a, angry: 0.35 },
    nose: 0x6b4a38,
    knobs: [0xe0b888, 0xcf9f6c, 0xf0d2a4],
    horn: 0xcf9f6c,
    tip: 0xfff0d0,
    paint: 0x2f9fa8,
    club: [0x8f5a3e, 0x7a4a34, 0xe0b888],
  });

/** Icebreaker: slate-grey under ice and snow, with a club of ice. */
const icebreaker = (): Build =>
  armored(
    {
      skin: {
        back: 0x3f5268,
        side: 0x5f768e,
        belly: 0xcfdde8,
        leg: 0x4d6278,
        foot: 0x2a3644,
        claw: 0xe8f8ff,
      },
      eyes: { iris: 0xffa03a, lid: 0x3f5268, angry: 0.35 },
      nose: 0x2a3644,
      knobs: [0x9fdcf4, 0x6fc0e4, 0xd8f4ff],
      horn: 0x6fc8ec,
      tip: 0xf4feff,
      paint: 0xe0693a,
      club: [0x54a8d0, 0x7fd0f0, 0x6fc8ec],
    },
    ({ body, tubes }) => snowOn(body, tubes.body, 9),
  );

/** Slagback: the ice melted, and lava cooled to black slag on its back. It still glows between the knobs. */
const slagback = (): Build =>
  armored(
    {
      skin: {
        back: 0x3a3036,
        side: 0x75594e,
        belly: 0xd9b48c,
        leg: 0x63493f,
        foot: 0x2a2024,
        claw: 0xe8d2ae,
      },
      eyes: { iris: 0xffd24a, lid: 0x3a3036, angry: 0.4 },
      nose: 0x2a2024,
      knobs: [0x2e272e, 0x453a42, 0x5a4a4e],
      horn: 0x54474e,
      tip: 0xff9a3a,
      paint: 0xff8a2a,
      club: [0x3a3036, 0xf0561a, 0xffb03a],
    },
    ({ body, tailAt, tubes }) => {
      const glow = [0xff5a1a, 0xff8a2a, 0xffc93a] as const;
      cracks(body, tubes.body, glow, { count: 26, seed: 21, width: 0.05 });
      cracks(tailAt, tubes.tail, glow, { count: 7, seed: 22, width: 0.03 });
    },
  );

/** Cap, rim and spots of the mushrooms of the Hollow. */
const CAPS = [
  [0xf25ab4, 0xffb0e0, 0xffecf8],
  [0x2cc8d0, 0xa4fff0, 0xecfffa],
  [0x985cf4, 0xd0b0ff, 0xf4eaff],
] as const;

/** Where they grow: how far along its back, the angle from the middle of it, and their size. */
const GROWN = [
  [0.2, -0.5, 0.75],
  [0.28, 0.55, 1],
  [0.4, -0.25, 1.35],
  [0.46, 0.95, 0.7],
  [0.52, -1, 0.85],
  [0.58, 0.3, 1.15],
  [0.7, -0.6, 1],
  [0.76, 0.5, 0.8],
  [0.84, -0.05, 0.65],
] as const;

/** Glowcap: blue as the night, with a garden of glowing mushrooms on its back and a club of light. */
const glowcap = (): Build =>
  armored(
    {
      skin: {
        back: 0x43548e,
        side: 0x6177b4,
        belly: 0xb4c8ec,
        leg: 0x506199,
        foot: 0x2c3560,
        claw: 0xc8fff0,
      },
      eyes: { iris: 0x8dfff0, lid: 0x232c54, angry: 0.35 },
      nose: 0x2c3560,
      knobs: [0x5f74b0, 0x6f8cc4, 0x5568a4],
      horn: 0x4fb6c8,
      tip: 0xd6fff4,
      paint: 0x7ffbe8,
      club: [0x3a4a80, 0x2fc4cc, 0xd6fff4],
    },
    ({ body, tubes }) => {
      GROWN.forEach(([t, angle, size], i) => {
        const [cap, rim, spot] = CAPS[i % CAPS.length] ?? CAPS[0];
        const from = tubes.body.at(t, angle, -0.03);
        // Straight up more than out of its back.
        const up = tubes.body
          .out(t, angle)
          .multiplyScalar(0.35)
          .add(v(0, 1, 0))
          .normalize();
        mushroom(body, from, up, size, { cap, rim, spot });
      });
    },
  );

/** Standing at `from` and growing towards `up`. */
function mushroom(
  to: Sculpt,
  from: Vector3,
  up: Vector3,
  size: number,
  { cap, rim, spot }: Readonly<Record<'cap' | 'rim' | 'spot', number>>,
): void {
  const turn = new Quaternion().setFromUnitVectors(v(0, 1, 0), up);
  const put = (shape: BufferGeometry, color: number) =>
    to.add(
      shape
        .scale(size, size, size)
        .applyQuaternion(turn)
        .translate(...from.toArray()),
      color,
    );
  put(new CylinderGeometry(0.022, 0.036, 0.18, 5).translate(0, 0.09, 0), 0xd6dcf4);
  put(new CylinderGeometry(0.142, 0.1, 0.04, 9).translate(0, 0.175, 0), rim);
  put(
    new SphereGeometry(0.13, 9, 3, 0, 2 * Math.PI, 0, Math.PI / 2)
      .scale(1, 0.7, 1)
      .translate(0, 0.19, 0),
    cap,
  );
  for (let i = 0; i < 4; i++) {
    const [turned, lean] = [i * 2.4, i === 0 ? 0.15 : 0.85];
    const at = v(
      Math.cos(turned) * Math.sin(lean),
      Math.cos(lean),
      Math.sin(turned) * Math.sin(lean),
    );
    put(
      new IcosahedronGeometry(0.02, 0).translate(at.x * 0.13, at.y * 0.09 + 0.19, at.z * 0.13),
      spot,
    );
  }
}

/** Both move and fall alike. */
const alike = {
  scale: 1.2,
  walk: lowAmble,
  swing: clubbing,
  defeats: [bowOut, dizzyFaint(0.2), skid(0.2)],
  halfWidth: 0.28,
  healthBar: { width: 0.95, above: 1.3 },
  raid: { favorite: 'homes', carriesOff: false },
} as const satisfies Partial<DinoLook>;

export const ankylosaurusLooks: DinoLooks = [
  { ...alike, name: 'Redrock', build: redrock },
  { ...alike, name: 'Glowcap', build: glowcap },
  { ...alike, name: 'Icebreaker', build: icebreaker },
  { ...alike, name: 'Slagback', build: slagback },
];
