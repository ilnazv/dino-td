import { cracks } from './cracks';
import { topple } from './defeats';
import type { DinoLooks } from './look';
import { type Sculpt, type Tube, v } from './sculpt';
import { both, type Shape, type Skin, theropod } from './theropod';
import { bellowing, drawingBreath, gulping, snapping, tyrantTread } from './walks';

const { PI, abs, sin } = Math;

/** Almost nothing but head and jaws, on two thick legs, with tiny arms. */
const shape: Shape = {
  headScale: 1.45,
  body: [
    [-0.36, 0.62, 0.14, 0.13],
    [-0.2, 0.64, 0.24, 0.215],
    [0.02, 0.645, 0.27, 0.24],
    [0.2, 0.7, 0.225, 0.2],
    [0.32, 0.79, 0.16, 0.145],
  ],
  neck: [
    [0.2, 0.74, 0.19, 0.165],
    [0.34, 0.86, 0.155, 0.14],
    [0.41, 0.96, 0.135, 0.125],
    [0.45, 1.03, 0.125, 0.12],
  ],
  skull: [
    [0.34, 1.03, 0.115, 0.115],
    [0.44, 1.07, 0.155, 0.155],
    [0.58, 1.055, 0.14, 0.13],
    [0.74, 1.02, 0.115, 0.1],
    [0.88, 0.99, 0.09, 0.085],
    [0.94, 0.97, 0.045, 0.055],
  ],
  jaw: [
    [0.42, 0.92, 0.055, 0.115],
    [0.6, 0.885, 0.06, 0.1],
    [0.78, 0.875, 0.05, 0.075],
    [0.9, 0.88, 0.022, 0.045],
  ],
  jawAt: [0.44, 0.94],
  tail: [
    [-0.27, 0.63, 0.18, 0.165],
    [-0.54, 0.63, 0.12, 0.11],
    [-0.86, 0.66, 0.07, 0.065],
    [-1.24, 0.72, 0.015, 0.015],
  ],
  hip: [-0.05, 0.54, 0.155],
  thigh: [0.27, 0.16],
  shin: [0.28, 0.08],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.28, 0.66, 0.14], size: 0.8 },
  eye: { at: [0.56, 1.12, 0.112], radius: 0.048 },
  teeth: 9,
};

/** What differs between his two hides. */
interface Hide {
  readonly skin: Skin;
  /** The colours of the cracks, and how many times as many there are. */
  readonly hot: readonly [number, number, number];
  readonly more: number;
  /** The shards on his back and their tips. */
  readonly shard: readonly [number, number];
}

/** Cooled lava, which only glows where it is cracked. */
const crust: Hide = {
  skin: {
    back: 0x2a232e,
    side: 0x453a47,
    belly: 0x6b3a32,
    leg: 0x352c37,
    foot: 0x1a151c,
    claw: 0xe8d2a8,
  },
  hot: [0xff5a1a, 0xffa02e, 0xffd85a],
  more: 1,
  shard: [0x1c1720, 0x8a7a92],
};

/** What is under it. */
const molten: Hide = {
  skin: {
    back: 0x8a1f12,
    side: 0xdc451c,
    belly: 0xffc04a,
    leg: 0x9c2a16,
    foot: 0x2a1418,
    claw: 0xffe27a,
  },
  hot: [0xffc93a, 0xfff2a0, 0xffe27a],
  more: 1.6,
  shard: [0x5a1a16, 0xffa02e],
};

/** Pairs of shards along his back, which take turns to stand further apart. */
function shards(
  to: (t: number) => Sculpt,
  tube: Tube,
  places: readonly number[],
  high: (t: number) => number,
  [color, tip]: Hide['shard'],
): void {
  for (const [i, t] of places.entries()) {
    for (const side of both) {
      const angle = side * (i % 2 ? 0.38 : 0.27);
      const from = tube.at(t, angle, -0.03);
      to(t).spike(from, from.clone().add(v(-0.1, high(t), angle * 0.22)), 0.12, color, tip, 4);
    }
  }
}

const tyrant =
  ({ skin, hot, more, shard }: Hide) =>
  () =>
    theropod(
      shape,
      skin,
      { iris: 0xffd23f, cat: true, lid: 0x141016, angry: 0.6 },
      ({ body, neck, head, thighs, tailAt, tubes }) => {
        const many = (count: number) => Math.round(count * more);
        cracks(body, tubes.body, hot, { count: many(22), seed: 3, width: 0.044 });
        cracks(neck, tubes.neck, hot, { count: many(9), seed: 5, width: 0.036 });
        cracks(tailAt, tubes.tail, hot, { count: many(18), seed: 7, width: 0.036 });
        for (const thigh of thighs)
          cracks(thigh, tubes.thigh, hot, { count: 7, seed: 9, width: 0.034 });

        const along = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.94];
        shards(
          () => body,
          tubes.body,
          along,
          (t) => 0.19 + 0.09 * sin(PI * t),
          shard,
        );
        shards(
          () => neck,
          tubes.neck,
          [0.3, 0.55, 0.8],
          () => 0.16,
          shard,
        );
        shards(tailAt, tubes.tail, [0.08, 0.2, 0.36, 0.5, 0.7], (t) => 0.18 - t * 0.14, shard);

        // The crown: seven horns, one of them broken off.
        const BROKEN = 2;
        for (let i = -3; i <= 3; i++) {
          const from = v(0.4 + abs(i) * 0.012, 1.19 - abs(i) * 0.012, i * 0.042);
          if (i === BROKEN) {
            head.spike(from, v(0.36, 1.27, i * 0.06), 0.085, 0xc9a878, 0x8a6a44, 5);
            continue;
          }
          const top = v(0.3, 1.44 - abs(i) * 0.02, i * 0.095);
          head.spike(from, top, 0.07, 0xb8935e, 0xfff0c8, 5);
        }
        for (const side of both) {
          head.spike(v(0.6, 1.16, side * 0.1), v(0.52, 1.27, side * 0.17), 0.08, ...shard, 5);
          tubes.skull.line(head, 0.55, 0.95, side * 0.7, 0.035, hot[1]);
        }
        // Old scars over one eye.
        for (const x of [0.6, 0.645, 0.69])
          head.leaf(v(x, 1.19, 0.05), v(x + 0.1, 1, 0.135), v(1, 0, 0), 0.02, 0xd98a80);
      },
      { sickle: false },
    );

export const tyrantKingLooks: DinoLooks = [
  {
    name: 'Tyrant King',
    scale: 2.15,
    build: tyrant(crust),
    under: { health: 0.5, build: tyrant(molten) },
    walk: tyrantTread,
    breath: drawingBreath,
    roar: bellowing,
    lunge: snapping,
    gulp: gulping,
    defeats: [topple(0.5)],
    halfWidth: 0.32,
    healthBar: { width: 1.8, above: 3.2 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
