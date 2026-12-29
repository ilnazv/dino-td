import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { rand } from '../../noise';

/** A shape and its colour. Facets that look up enough can have another colour, for moss. */
type Piece = readonly [BufferGeometry, number, { color: number; above: number }?];
type Place = (shape: BufferGeometry) => BufferGeometry;

const { PI, cos, sin, sqrt } = Math;

const STONE = 0x97928a;
const MOSS = 0x7fa552;
const LIGHT_MOSS = 0x86ad58;
const CUT_WOOD = 0xdcb77e;
const BARK = 0x80573a;
const BONE = 0xf3ead2;
const OLD_BONE = 0xe6dabb;

/**
 * Each is built around the middle of its tiles, by the object's id. `left` is the share of it that has not been
 * cleared away yet, from 1 for a whole one to just above 0.
 */
const builders: Readonly<Record<string, (left: number) => Piece[]>> = {
  // What slid down from the cliffs, with a stone and a branch in it.
  'snow-heap': (left) => {
    const size = worn(left);
    return [
      rock(0, 0, 0.42 * size, 31, 0xf2f7fd),
      rock(0.24, 0.17, 0.25 * size, 32, 0xdfeaf6),
      rock(-0.25, 0.16, 0.22 * size, 33, 0xe9f1f9),
      rock(0.05, -0.27, 0.2 * size, 34, 0xffffff),
      rock(-0.32, -0.2, 0.1, 35, 0x8f8c9c),
      [
        new CylinderGeometry(0.02, 0.03, 0.5, 5)
          .rotateZ(0.9)
          .rotateY(0.6)
          .translate(0.2, 0.3 * size, -0.05),
        BARK,
      ],
    ];
  },
  // Its runners have left two tracks in the snow.
  sled: (left) => {
    const bar = (
      x: number,
      y: number,
      z: number,
      long: number,
      wide: number,
      color: number,
    ): Piece => [new BoxGeometry(long, 0.05, wide).translate(x, y, z), color];
    return [
      ...[-0.17, 0.17].map((z) => bar(-0.25, 0.005, z, 1.3, 0.06, 0x8fa6c0)),
      ...[-0.17, 0.17].map((z) => bar(0.25, 0.07, z, 0.9 * worn(left), 0.05, BARK)),
      ...Array.from({ length: Math.ceil(5 * left) }, (_, i) =>
        bar(-0.08 + i * 0.16, 0.15, 0, 0.11, 0.46, i % 2 ? 0xa9834f : 0x94703f),
      ),
      [new CylinderGeometry(0.025, 0.025, 0.42, 6).rotateX(PI / 2).translate(0.72, 0.16, 0), BARK],
    ];
  },
  // Hides over poles, with a side torn open and snow on it.
  tent: (left) => [
    [
      new ConeGeometry(0.68 * worn(left), 1.05 * worn(left), 7, 1, true, 1.2, 4.9).translate(
        0,
        0.52 * worn(left),
        0,
      ),
      0xa87c58,
    ],
    [new CylinderGeometry(0.6, 0.62, 0.02, 9).translate(0, 0.01, 0), 0x6e5a50],
    ...Array.from({ length: Math.ceil(4 * left) }, (_, i): Piece => {
      const pole = new CylinderGeometry(0.025, 0.03, 1.35 * worn(left), 5);
      return [
        pole
          .translate(0, 0.6 * worn(left), 0)
          .rotateZ(0.42)
          .translate(0.26, 0, 0)
          .rotateY(0.5 + i * 1.55),
        BARK,
      ];
    }),
    ...(left > 0.6
      ? [rock(-0.62, 0.5, 0.14, 11, 0xf2f7fd), rock(0.6, -0.55, 0.17, 12, 0xf2f7fd)]
      : []),
  ],
  // A ring of stones as around the fires that burn, with cold ash and burnt wood in it.
  'fire-pit': (left) => [
    [new CylinderGeometry(0.3, 0.33, 0.03, 10).translate(0, 0.02, 0), 0x57525c],
    [new CylinderGeometry(0.13, 0.17, 0.03, 8).translate(0.04, 0.04, -0.03), 0xb4b0b8],
    ...Array.from({ length: 9 }, (_, i): Piece => {
      const turn = (i / 9) * 2 * PI;
      return rock(cos(turn) * 0.37, sin(turn) * 0.37, 0.1 + 0.03 * rand(i, 1, 94), i, 0x77737f);
    }),
    ...Array.from({ length: Math.ceil(4 * left) }, (_, i): Piece => {
      const wood = new CylinderGeometry(0.045, 0.05, 0.5, 6).rotateZ(PI / 2);
      return [wood.rotateY(0.4 + i * 0.8).translate(0, 0.08 + i * 0.03, 0), 0x2f2a2c];
    }),
  ],
  boulder: (left) => [
    mossy(rock(0, 0, 0.4 * worn(left), 3), MOSS, 0.82),
    ...(left > 0.7 ? [rock(0.32, 0.27, 0.13, 5)] : []),
    ...(left > 0.4 ? [rock(-0.33, 0.24, 0.1, 6)] : []),
    ...rubble(0, 0, 0.34, left),
  ],
  rubble: (left) => {
    const layers = [0xa4583a, 0xd08a58, 0xb5663e, 0xe0a870];
    return [
      ...layers.slice(0, Math.ceil(4 * left)).map((color, i): Piece => {
        const layer = new CylinderGeometry(0.33 - i * 0.035, 0.35 - i * 0.035, 0.11, 7);
        return [
          layer
            .translate(0, 0.07 + i * 0.105, 0)
            .rotateZ(0.16)
            .rotateY(0.6),
          color,
        ];
      }),
      ...(left === 1
        ? [
            [
              new CylinderGeometry(0.2, 0.23, 0.03, 7)
                .translate(0, 0.45, 0)
                .rotateZ(0.16)
                .rotateY(0.6),
              0xdcb862,
            ] as const,
          ]
        : []),
      rock(0.33, 0.24, 0.13, 5, 0xb5663e),
      rock(-0.32, 0.27, 0.11, 6, 0xd08a58),
      rock(0.12, -0.37, 0.1, 8, 0xa4583a),
    ];
  },
  stump: (left) => [
    [
      rough(new CylinderGeometry(0.27, 0.34, 0.38, 9), 0.03, 2)
        .translate(0, 0.19, 0)
        .scale(1, worn(left), 1),
      0x7a5232,
    ],
    ...(
      [
        [0.24, 0.39, 9, CUT_WOOD],
        [0.15, 0.396, 9, 0xc99c62],
        [0.07, 0.402, 7, 0xb0824c],
      ] as const
    ).map(([radius, y, sides, color]): Piece => {
      const ring = new CylinderGeometry(radius, radius, 0.02, sides);
      return [ring.translate(0, y - 0.38 * (1 - worn(left)), 0), color];
    }),
    ...[0.3, 1.6, 2.9, 4.3, 5.3].slice(0, Math.ceil(5 * left)).map((turn): Piece => {
      const root = new ConeGeometry(0.1, 0.34, 4).rotateZ(-PI / 2 - 0.35);
      return [root.translate(0.36, 0.06, 0).rotateY(turn), 0x6c472b];
    }),
    ...(left > 0.8 ? toadstool(0.27, 0.12, 0.24, 1.1, 0xe08a3e) : []),
    ...(left > 0.8 ? toadstool(0.36, 0.02, 0.14, 0.8, 0xe08a3e) : []),
  ],
  mound: (left) => {
    const cones = [
      { x: -0.02, z: -0.04, radius: 0.3, height: 0.85, sides: 8, by: 0.09, color: 0xb5764a },
      { x: 0.2, z: 0.1, radius: 0.2, height: 0.55, sides: 7, by: 0.07, color: 0xc08556 },
      { x: -0.2, z: 0.18, radius: 0.18, height: 0.4, sides: 7, by: 0.06, color: 0xa86b42 },
    ];
    const lifts = [0.42, 0.27, 0.2];
    return [
      ...cones.flatMap(({ x, z, radius, height, sides, by, color }, i): Piece[] => {
        const share = shareOf(left, cones.length, i);
        if (share === 0) return [];
        const cone = rough(new ConeGeometry(radius, height, sides, 4 - i), by, 4 + i)
          .translate(0, lifts[i] ?? 0, 0)
          .scale(1, worn(share), 1);
        return [[cone.translate(x, 0, z), color], ...rubble(x, z, radius, share, color)];
      }),
      ...(left === 1
        ? [
            dot(0.1, 0.33, 0.13, 0.03, 0x5a3420),
            dot(0, 0.2, 0.24, 0.03, 0x5a3420),
            dot(0.27, 0.2, 0.22, 0.03, 0x5a3420),
          ]
        : []),
    ];
  },
  bush: (left) => {
    const balls = [
      { x: -0.08, y: 0.27, z: -0.08, radius: 0.3, color: 0x4f8f3e },
      { x: 0.2, y: 0.2, z: 0.1, radius: 0.22, color: 0x5fa148 },
      { x: -0.18, y: 0.17, z: 0.2, radius: 0.2, color: 0x6bad4f },
    ];
    return balls.flatMap(({ x, y, z, radius, color }, ball) => [
      [
        rough(new IcosahedronGeometry(radius, 1), radius * 0.3, ball + 1).translate(x, y, z),
        color,
      ] as const,
      // Berries on the side that the camera sees.
      ...repeat(Math.ceil(5 * left), (i) => {
        const turn = PI / 4 + chance(i * 3 + ball, 1) * 3.2;
        const up = 0.7 + chance(i * 3 + ball, 2) * 0.9;
        const out = cos(up) * radius;
        const [bx, bz] = [x + sin(turn) * out, z + cos(turn) * out];
        return dot(bx, y + sin(up) * radius, bz, 0.036, 0xd63a4a);
      }),
    ]);
  },
  nest: (left) => [
    [new CylinderGeometry(0.33, 0.36, 0.08, 10).translate(0, 0.04, 0), 0x7d5a34],
    ...repeat(Math.ceil(34 * Math.min(1, left * 1.6)), (i) => {
      const twig = new CylinderGeometry(0.014, 0.018, 0.34, 4)
        .rotateX(PI / 2 + chance(i, 3) * 0.7)
        .rotateY(chance(i, 4) * 0.7)
        .translate(0.33 + chance(i, 5) * 0.06, 0.08 + (i % 4) * 0.035, 0);
      return [twig.rotateY((i / 34) * PI * 2), oneOf(i, 0x8f6a3e, 0xa9834f, 0x6f4e2c)];
    }),
    ...(left > 0.6 ? egg(-0.1, 0.02, 0.12, 0xf2e6cb) : []),
    ...(left > 0.75 ? egg(0.11, -0.06, -0.16, 0xe3efe0) : []),
    ...(left > 0.9 ? egg(0.03, 0.14, 0.36, 0xf0dcc0) : []),
  ],
  plant: (left) => [
    ...repeat(Math.ceil(3 + 4 * left), (i) =>
      bigLeaf((i / 7) * PI * 2, 0.5, 1.15, 0.17, oneOf(i, 0x3fa062, 0x2f8a55)),
    ),
    ...repeat(Math.ceil(2 + 3 * left), (i) =>
      bigLeaf((i / 5) * PI * 2 + 0.4, 0.62, 0.6, 0.18, oneOf(i, 0x48ad6a, 0x5cc07a)),
    ),
    [new ConeGeometry(0.075, 0.4, 5).translate(0, 0.5, 0), 0xf2a63c],
  ],
  snapper: (left) => [
    ...repeat(Math.ceil(2 + 4 * left), (i) =>
      bigLeaf((i / 6) * PI * 2, 0.4, 1.25, 0.11, oneOf(i, 0x62ad4d, 0x4c9a45)),
    ),
    ...trap(0, 0, 1, 0.8),
    ...trap(0.18, 0.2, 0.7, 0.2),
    ...trap(-0.24, 0.12, 0.65, 1.5),
  ],
  log: (left) => {
    // The crew cuts pieces off the end at +x, and stacks them where it was.
    const end = -0.8 + 1.6 * left;
    const trunk = rough(new CylinderGeometry(0.23, 0.26, 1.6, 9, 5), 0.05, 7)
      .rotateZ(PI / 2)
      .scale(left, 1, 1)
      .translate((end - 0.8) / 2, 0.23, 0);
    const billets = [
      [0.76, 0.13],
      [0.48, 0.13],
      [0.62, 0.35],
    ] as const;
    return [
      mossy([trunk, BARK], 0x78a04c, 0.9),
      ...[-0.81, end + 0.01 - (1 - left) * 0.01].flatMap((x): Piece[] => [
        [disc(0.21, 0.02).translate(x, 0.23, 0), CUT_WOOD],
        [disc(0.11, 0.024).translate(x, 0.23, 0), 0xb98a54],
      ]),
      ...(end > -0.2
        ? [
            [
              new CylinderGeometry(0.05, 0.08, 0.34, 6)
                .rotateX(0.7)
                .rotateZ(0.4)
                .translate(-0.3, 0.5, 0.16),
              BARK,
            ] as const,
          ]
        : []),
      ...(
        [
          [0.35, 0.38, 0.14, 1.2],
          [0.5, 0.36, 0.17, 0.8],
          [0.12, 0, 0.33, 0.9],
        ] as const
      ).flatMap(([x, y, z, size]) => (x < end - 0.05 ? toadstool(x, y, z, size, 0xd9553f) : [])),
      ...billets.slice(0, Math.floor((1 - left) * 4)).flatMap(([x, y]): Piece[] => [
        [new CylinderGeometry(0.13, 0.13, 0.5, 8).rotateX(PI / 2).translate(x, y, 0), BARK],
        [new CylinderGeometry(0.11, 0.11, 0.52, 8).rotateX(PI / 2).translate(x, y, 0), CUT_WOOD],
      ]),
    ];
  },
  // Carried off from the tail to the skull: the tail, five ribs, the spine and the skull.
  skeleton: (left) => [
    ...(left > 1 / 8 ? skeletonSpine(left) : []),
    ...[0.22, 0.3, 0.34, 0.32, 0.25]
      .slice(0, Math.max(0, Math.ceil(left * 8) - 2))
      .map((radius, i): Piece => {
        const rib = new TorusGeometry(radius, 0.036, 4, 9, PI * 1.25).rotateZ(-PI / 8);
        return [rib.rotateY(PI / 2).translate(-0.55 + i * 0.2, 0.13, 0), BONE];
      }),
    ...repeat(left > 7 / 8 ? 4 : 0, (i) =>
      dot(-0.68 - i * 0.075, 0.24 - i * 0.06, i * 0.03, 0.05 - i * 0.008, OLD_BONE),
    ),
    [
      rough(new IcosahedronGeometry(0.24, 1), 0.03, 3)
        .scale(1.05, 0.78, 0.8)
        .translate(0.62, 0.2, 0.04),
      BONE,
    ],
    [new BoxGeometry(0.28, 0.16, 0.2).rotateZ(-0.15).translate(0.8, 0.13, 0.04), BONE],
    ...[-1, 1].flatMap((side): Piece[] => [
      dot(0.74, 0.28, 0.04 + side * 0.14, 0.048, 0x4a3b2a),
      [
        new ConeGeometry(0.045, 0.32, 5).rotateZ(-0.7).translate(0.7, 0.45, 0.04 + side * 0.11),
        0xfff8e6,
      ],
    ]),
  ],
  pond: (left) => [
    // Above the markers for tiles, so that a selected pond keeps its water.
    pool(0.84, 0.024, 0x8a7a4a),
    ...(left < 1 ? [pool(0.79, 0.026, 0x6b5536)] : []),
    pool(0.76 * sqrt(left), 0.028, 0x3f9bab),
    pool(0.58 * sqrt(left), 0.032, 0x54b3bf),
    pool(0.3 * sqrt(left), 0.036, 0x6cc6cd),
    ...repeat(Math.ceil(17 * Math.min(1, left * 2)), (i) => {
      const turn = (i / 17) * PI * 2;
      const out = shore(-turn) * 0.83;
      const radius = 0.105 + chance(i, 8) * 0.06;
      const color = oneOf(i, STONE, 0xa9a294, 0x857f78);
      return rock(cos(turn) * out, sin(turn) * out, radius, i, color, 0.7);
    }),
    ...(left > 0.35 ? [lilyPad(-0.25, 0.25, 0.13)] : []),
    ...(left > 0.6 ? [lilyPad(0.02, 0.4, 0.1)] : []),
    ...(left > 0.5 ? [lilyPad(0.35, -0.05, 0.12)] : []),
    ...repeat(left > 0.35 ? 5 : 0, (i) => {
      const petal = new ConeGeometry(0.035, 0.12, 4).translate(0, 0.05, 0).rotateZ(-0.5);
      return [petal.rotateY((i / 5) * PI * 2).translate(-0.25, 0.04, 0.25), 0xf4a6c4];
    }),
    ...repeat(Math.ceil(11 * left), (i) => {
      const reed = new ConeGeometry(0.02, 0.42 + chance(i, 9) * 0.2, 3)
        .translate(0, 0.2, 0)
        .rotateZ(chance(i, 10) * 0.4);
      const [x, z] = [-0.52 + chance(i, 11) * 0.3, -0.5 + chance(i, 12) * 0.25];
      return [reed.translate(x, 0, z), oneOf(i, 0x79b356, 0x5a9a48)];
    }),
    ...repeat(left > 0.75 ? 3 : 0, (i) => {
      const bulrush = new CylinderGeometry(0.032, 0.032, 0.13, 5);
      return [bulrush.translate(-0.6 + i * 0.12, 0.46 - i * 0.04, -0.52 + (i % 2) * 0.1), 0x7a4a2c];
    }),
  ],
  rocks: (left) => {
    const big = [
      {
        x: -0.3,
        z: -0.3,
        radius: 0.56,
        seed: 11,
        color: 0x918c85,
        tall: 0.95,
        moss: MOSS,
        up: 0.75,
      },
      { x: 0.42, z: -0.02, radius: 0.4, seed: 12, color: 0xa09a90, moss: LIGHT_MOSS, up: 0.8 },
      { x: -0.2, z: 0.48, radius: 0.33, seed: 13, color: 0x89847e, moss: MOSS, up: 0.8 },
    ];
    return [
      ...big.flatMap(({ x, z, radius, seed, color, tall, moss, up }, i): Piece[] => {
        const share = shareOf(left, big.length, i);
        if (share === 0) return [];
        const stone = rock(x, z, radius * worn(share), seed, color, tall);
        return [mossy(stone, moss, up), ...rubble(x, z, radius, share, color)];
      }),
      ...(left > 0.8 ? [rock(0.4, 0.58, 0.17, 14, 0xa9a294)] : []),
      ...(left > 0.5 ? [rock(0.72, 0.42, 0.11, 15)] : []),
      ...(left > 0.7 ? [rock(-0.72, 0.4, 0.12, 16)] : []),
      ...(left > 0.85 ? [0.2, 1.3, 2.4, 3.5, 4.6, 5.6] : []).map((turn, i): Piece => {
        const frond = new ConeGeometry(0.05, 0.32, 4).scale(1, 1, 0.3).translate(0, 0.16, 0);
        const leaning = frond.rotateZ(-0.9).rotateY(turn);
        return [leaning.translate(0.16, 0.02, 0.44), oneOf(i, 0x63a64a, 0x4f9440)];
      }),
    ];
  },
  stones: (left) => {
    const slabs = [
      [-0.48, -0.42, 0.95, 0.75, 0.05],
      [0.35, -0.55, 0.8, 0.45, -0.08],
      [-0.58, 0.42, 0.7, 1.1, 0.1],
    ] as const;
    const fallen = shareOf(left, 4, 3);
    return [
      ...slabs.flatMap(([x, z, height, turn, lean], i): Piece[] => {
        const share = shareOf(left, 4, i);
        if (share === 0) return [];
        return [...slab(x, z, height, turn, lean, i + 1, share), ...rubble(x, z, 0.25, share)];
      }),
      ...(fallen > 0
        ? [
            mossy(
              [
                rough(new BoxGeometry(0.72, 0.17, 0.36, 3, 1, 2), 0.06, 4)
                  .scale(worn(fallen), 1, 1)
                  .rotateY(0.5)
                  .translate(0.3, 0.09, 0.36),
                0x9a948a,
              ],
              LIGHT_MOSS,
              0.95,
            ),
          ]
        : []),
      ...(left > 0.6 ? [rock(0.72, -0.12, 0.11, 21)] : []),
      ...(left > 0.75 ? [rock(-0.05, 0.02, 0.09, 22)] : []),
      ...(left > 0.7 ? [rock(-0.12, 0.7, 0.12, 23)] : []),
    ];
  },
};

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true });

/**
 * The object with this id as one shape, or null if the jungle has none. `left` is the share of it that is not
 * cleared yet, above 0. `size` is how big it is, where 1 fills its tiles. `moss` colours all the moss on it.
 */
export function createJungleObstacle(id: string, left = 1, size = 1, moss?: number): Mesh | null {
  const pieces = builders[id]?.(left);
  if (!pieces) return null;
  const mesh = new Mesh(join(pieces, moss).scale(size, size, size), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The share left of one of several parts that are cleared one by one, the last one first. */
export function shareOf(left: number, parts: number, part: number): number {
  return Math.min(1, Math.max(0, left * parts - part));
}

/** The size of a part that is being broken up. The last blow finishes it off before it is tiny. */
export function worn(share: number): number {
  return 0.35 + 0.65 * share;
}

/** Bits that lie around a part while it is being broken up. */
function rubble(x: number, z: number, reach: number, share: number, color = STONE): Piece[] {
  if (share === 1) return [];
  return repeat(Math.ceil((1 - share) * 6), (i) => {
    const turn = i * 2.4 + x * 5;
    return rock(x + cos(turn) * reach, z + sin(turn) * reach, 0.06 + (i % 3) * 0.02, 30 + i, color);
  });
}

function skeletonSpine(left: number): Piece[] {
  // It drops to the ground without the ribs.
  const spine = new CylinderGeometry(0.05, 0.06, 1.35, 5).rotateZ(PI / 2 + 0.12);
  return [[spine.translate(-0.18, left > 0.25 ? 0.42 : 0.14, 0), OLD_BONE]];
}

function join(pieces: readonly Piece[], mossColor?: number): BufferGeometry {
  const [positions, colors]: [number[], number[]] = [[], []];
  for (const [shape, color, moss] of pieces) {
    const corners = (shape.index ? shape.toNonIndexed() : shape).getAttribute('position');
    for (let i = 0; i < corners.count; i += 3) {
      const corner = (offset: number) => new Vector3().fromBufferAttribute(corners, i + offset);
      const [a, b, c] = [corner(0), corner(1), corner(2)];
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const shown = new Color(moss && normal.y > moss.above ? (mossColor ?? moss.color) : color);
      for (const { x, y, z } of [a, b, c]) {
        positions.push(x, y, z);
        colors.push(shown.r, shown.g, shown.b);
      }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
}

function repeat(count: number, make: (i: number) => Piece): Piece[] {
  return Array.from({ length: count }, (_, i) => make(i));
}

/** From -0.5 to 0.5, always the same for the same numbers. */
function chance(i: number, choice: number): number {
  return rand(i, choice, 777) - 0.5;
}

/** Takes turns between colours. */
function oneOf(i: number, ...colors: number[]): number {
  return colors[i % colors.length] ?? 0xffffff;
}

/** Shifts corners a little, the same for facets that share one. */
function rough(shape: BufferGeometry, by: number, seed: number): BufferGeometry {
  const corners = shape.getAttribute('position');
  for (let i = 0; i < corners.count; i++) {
    const [x, y, z] = [corners.getX(i), corners.getY(i), corners.getZ(i)];
    const key = (value: number) => Math.round(value * 500);
    const [a, b] = [key(x) * 7 + key(y) * 131, key(z) * 17 + seed];
    const shift = (axis: number) => (rand(a, b, axis) - 0.5) * by;
    corners.setXYZ(i, x + shift(1), y + shift(2), z + shift(3));
  }
  return shape;
}

function mossy([shape, color]: Piece, moss: number, above: number): Piece {
  return [shape, color, { color: moss, above }];
}

function rock(
  x: number,
  z: number,
  radius: number,
  seed: number,
  color = STONE,
  tall = 0.8,
): Piece {
  const shape = rough(new IcosahedronGeometry(radius, 1), radius * 0.32, seed)
    .scale(1.05, tall, 0.95)
    .rotateY(seed);
  return [shape.translate(x, radius * tall * 0.6, z), color];
}

function dot(x: number, y: number, z: number, radius: number, color: number): Piece {
  return [new IcosahedronGeometry(radius, 0).translate(x, y, z), color];
}

function toadstool(x: number, y: number, z: number, size: number, color: number): Piece[] {
  const foot = new CylinderGeometry(0.025 * size, 0.035 * size, 0.1 * size, 5);
  const cap = new ConeGeometry(0.085 * size, 0.08 * size, 7);
  return [
    [foot.translate(x, y + 0.05 * size, z), 0xf0e4c8],
    [cap.translate(x, y + 0.13 * size, z), color],
  ];
}

/** An upright round slice, seen from the end of a log. */
function disc(radius: number, thickness: number): BufferGeometry {
  return new CylinderGeometry(radius, radius, thickness, 9).rotateZ(PI / 2);
}

function egg(x: number, z: number, lean: number, color: number): Piece[] {
  const shell = new SphereGeometry(0.115, 7, 6).scale(0.85, 1.25, 0.85).rotateZ(lean);
  return [
    [shell.translate(x, 0.2, z), color],
    ...repeat(4, (i) =>
      dot(x + 0.07 * sin(i * 1.1), 0.18 + i * 0.045, z + 0.075 * cos(i * 1.1), 0.02, 0xb98a5a),
    ),
  ];
}

/** A broad leaf that leans outwards from the middle. */
function bigLeaf(turn: number, length: number, lean: number, width: number, color: number): Piece {
  const leaf = new SphereGeometry(1, 4, 4)
    .scale(0.035, length / 2, width)
    .translate(0, length / 2, 0)
    .rotateZ(-lean);
  return [leaf.translate(0.03, 0, 0).rotateY(turn), color];
}

/** An open mouth with teeth on a stalk. */
function trap(x: number, z: number, size: number, turn: number): Piece[] {
  const place: Place = (shape) =>
    shape
      .scale(size, size, size)
      .rotateY(-turn)
      .translate(x, 0.42 * size, z);
  const half = (start: number) =>
    new SphereGeometry(0.2, 7, 4, 0, PI * 2, start, PI / 2).scale(1, 0.6, 0.8);
  const mouth = new CylinderGeometry(0.19, 0.19, 0.012, 7).scale(1, 1, 0.8).rotateZ(-0.15);
  return [
    [new CylinderGeometry(0.025, 0.035, 0.42 * size, 5).translate(x, 0.21 * size, z), 0x5a9a48],
    [place(half(0).rotateZ(0.55).translate(-0.02, 0.1, 0)), 0xc94a62],
    [
      place(
        half(PI / 2)
          .rotateZ(-0.15)
          .translate(0, 0.06, 0),
      ),
      0x7fb852,
    ],
    [place(mouth.translate(0, 0.065, 0)), 0x7c2438],
    ...[-0.6, -0.2, 0.2, 0.6].map((angle): Piece => {
      const tooth = new ConeGeometry(0.02, 0.07, 4);
      return [place(tooth.translate(0.18 * cos(angle), 0.07, 0.16 * sin(angle))), 0xfff6e0];
    }),
  ];
}

/** How far the water reaches in each direction, where 1 is a circle. */
function shore(turn: number): number {
  return 1 + 0.09 * sin(turn * 3 + 1) + 0.05 * sin(turn * 5);
}

function pool(radius: number, height: number, color: number): Piece {
  const shape = new CircleGeometry(radius, 28);
  const corners = shape.getAttribute('position');
  for (let i = 0; i < corners.count; i++) {
    const [x, y] = [corners.getX(i), corners.getY(i)];
    const out = shore(Math.atan2(y, x));
    corners.setXYZ(i, x * out, height, -y * out);
  }
  return [shape, color];
}

function lilyPad(x: number, z: number, radius: number): Piece {
  const pad = new CircleGeometry(radius, 8, 0.4, 5.5).rotateX(-PI / 2);
  return [pad.translate(x, 0.04, z), 0x6fb350];
}

/** A standing stone with a painted spiral, broken off at the top once less than all of it is left. */
function slab(
  x: number,
  z: number,
  height: number,
  turn: number,
  lean: number,
  seed: number,
  share = 1,
): Piece[] {
  const place: Place = (shape) => shape.rotateZ(lean).rotateY(turn).translate(x, 0, z);
  const stone = rough(new BoxGeometry(0.38, height, 0.2, 2, 3, 1), 0.07, seed)
    .translate(0, height / 2, 0)
    .scale(1, worn(share), 1);
  const outer = new TorusGeometry(0.085, 0.016, 4, 10, PI * 1.6);
  const inner = new TorusGeometry(0.038, 0.014, 4, 8, PI * 1.5).rotateZ(2);
  return [
    mossy([place(stone), 0xa39d92], LIGHT_MOSS, 0.8),
    ...(share > 0.8
      ? [
          [place(outer.translate(0, height * 0.64, 0.125)), 0xc4573a] as const,
          [place(inner.translate(0, height * 0.64, 0.125)), 0xc4573a] as const,
        ]
      : []),
  ];
}
