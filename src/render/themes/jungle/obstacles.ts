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

const { PI, cos, sin } = Math;

const STONE = 0x97928a;
const MOSS = 0x7fa552;
const LIGHT_MOSS = 0x86ad58;
const CUT_WOOD = 0xdcb77e;
const BARK = 0x80573a;
const BONE = 0xf3ead2;
const OLD_BONE = 0xe6dabb;

/** Each is built around the middle of its tiles, by the object's id. */
const builders: Readonly<Record<string, () => Piece[]>> = {
  boulder: () => [
    mossy(rock(0, 0, 0.4, 3), MOSS, 0.82),
    rock(0.32, 0.27, 0.13, 5),
    rock(-0.33, 0.24, 0.1, 6),
  ],
  stump: () => [
    [rough(new CylinderGeometry(0.27, 0.34, 0.38, 9), 0.03, 2).translate(0, 0.19, 0), 0x7a5232],
    [new CylinderGeometry(0.24, 0.24, 0.02, 9).translate(0, 0.39, 0), CUT_WOOD],
    [new CylinderGeometry(0.15, 0.15, 0.02, 9).translate(0, 0.396, 0), 0xc99c62],
    [new CylinderGeometry(0.07, 0.07, 0.02, 7).translate(0, 0.402, 0), 0xb0824c],
    ...[0.3, 1.6, 2.9, 4.3, 5.3].map((turn): Piece => {
      const root = new ConeGeometry(0.1, 0.34, 4).rotateZ(-PI / 2 - 0.35);
      return [root.translate(0.36, 0.06, 0).rotateY(turn), 0x6c472b];
    }),
    ...toadstool(0.27, 0.12, 0.24, 1.1, 0xe08a3e),
    ...toadstool(0.36, 0.02, 0.14, 0.8, 0xe08a3e),
  ],
  mound: () => [
    [rough(new ConeGeometry(0.3, 0.85, 8, 4), 0.09, 4).translate(-0.02, 0.42, -0.04), 0xb5764a],
    [rough(new ConeGeometry(0.2, 0.55, 7, 3), 0.07, 5).translate(0.2, 0.27, 0.1), 0xc08556],
    [rough(new ConeGeometry(0.18, 0.4, 7, 2), 0.06, 6).translate(-0.2, 0.2, 0.18), 0xa86b42],
    dot(0.1, 0.33, 0.13, 0.03, 0x5a3420),
    dot(0, 0.2, 0.24, 0.03, 0x5a3420),
    dot(0.27, 0.2, 0.22, 0.03, 0x5a3420),
  ],
  bush: () => {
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
      ...repeat(5, (i) => {
        const turn = PI / 4 + chance(i * 3 + ball, 1) * 3.2;
        const up = 0.7 + chance(i * 3 + ball, 2) * 0.9;
        const out = cos(up) * radius;
        const [bx, bz] = [x + sin(turn) * out, z + cos(turn) * out];
        return dot(bx, y + sin(up) * radius, bz, 0.036, 0xd63a4a);
      }),
    ]);
  },
  nest: () => [
    [new CylinderGeometry(0.33, 0.36, 0.08, 10).translate(0, 0.04, 0), 0x7d5a34],
    ...repeat(34, (i) => {
      const twig = new CylinderGeometry(0.014, 0.018, 0.34, 4)
        .rotateX(PI / 2 + chance(i, 3) * 0.7)
        .rotateY(chance(i, 4) * 0.7)
        .translate(0.33 + chance(i, 5) * 0.06, 0.08 + (i % 4) * 0.035, 0);
      return [twig.rotateY((i / 34) * PI * 2), oneOf(i, 0x8f6a3e, 0xa9834f, 0x6f4e2c)];
    }),
    ...egg(-0.1, 0.02, 0.12, 0xf2e6cb),
    ...egg(0.11, -0.06, -0.16, 0xe3efe0),
    ...egg(0.03, 0.14, 0.36, 0xf0dcc0),
  ],
  plant: () => [
    ...repeat(7, (i) => bigLeaf((i / 7) * PI * 2, 0.5, 1.15, 0.17, oneOf(i, 0x3fa062, 0x2f8a55))),
    ...repeat(5, (i) =>
      bigLeaf((i / 5) * PI * 2 + 0.4, 0.62, 0.6, 0.18, oneOf(i, 0x48ad6a, 0x5cc07a)),
    ),
    [new ConeGeometry(0.075, 0.4, 5).translate(0, 0.5, 0), 0xf2a63c],
  ],
  snapper: () => [
    ...repeat(6, (i) => bigLeaf((i / 6) * PI * 2, 0.4, 1.25, 0.11, oneOf(i, 0x62ad4d, 0x4c9a45))),
    ...trap(0, 0, 1, 0.8),
    ...trap(0.18, 0.2, 0.7, 0.2),
    ...trap(-0.24, 0.12, 0.65, 1.5),
  ],
  log: () => [
    mossy(
      [
        rough(new CylinderGeometry(0.23, 0.26, 1.6, 9, 5), 0.05, 7)
          .rotateZ(PI / 2)
          .translate(0, 0.23, 0),
        BARK,
      ],
      0x78a04c,
      0.9,
    ),
    ...[-0.81, 0.81].flatMap((x): Piece[] => [
      [disc(0.21, 0.02).translate(x, 0.23, 0), CUT_WOOD],
      [disc(0.11, 0.024).translate(x, 0.23, 0), 0xb98a54],
    ]),
    [
      new CylinderGeometry(0.05, 0.08, 0.34, 6)
        .rotateX(0.7)
        .rotateZ(0.4)
        .translate(-0.3, 0.5, 0.16),
      BARK,
    ],
    ...toadstool(0.35, 0.38, 0.14, 1.2, 0xd9553f),
    ...toadstool(0.5, 0.36, 0.17, 0.8, 0xd9553f),
    ...toadstool(0.12, 0, 0.33, 0.9, 0xd9553f),
  ],
  skeleton: () => [
    [
      new CylinderGeometry(0.05, 0.06, 1.35, 5).rotateZ(PI / 2 + 0.12).translate(-0.18, 0.42, 0),
      OLD_BONE,
    ],
    ...[0.22, 0.3, 0.34, 0.32, 0.25].map((radius, i): Piece => {
      const rib = new TorusGeometry(radius, 0.036, 4, 9, PI * 1.25).rotateZ(-PI / 8);
      return [rib.rotateY(PI / 2).translate(-0.55 + i * 0.2, 0.13, 0), BONE];
    }),
    ...repeat(4, (i) =>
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
  pond: () => [
    // Above the markers for tiles, so that a selected pond keeps its water.
    pool(0.84, 0.024, 0x8a7a4a),
    pool(0.76, 0.028, 0x3f9bab),
    pool(0.58, 0.032, 0x54b3bf),
    pool(0.3, 0.036, 0x6cc6cd),
    ...repeat(17, (i) => {
      const turn = (i / 17) * PI * 2;
      const out = shore(-turn) * 0.83;
      const radius = 0.105 + chance(i, 8) * 0.06;
      const color = oneOf(i, STONE, 0xa9a294, 0x857f78);
      return rock(cos(turn) * out, sin(turn) * out, radius, i, color, 0.7);
    }),
    lilyPad(-0.25, 0.25, 0.13),
    lilyPad(0.02, 0.4, 0.1),
    lilyPad(0.35, -0.05, 0.12),
    ...repeat(5, (i) => {
      const petal = new ConeGeometry(0.035, 0.12, 4).translate(0, 0.05, 0).rotateZ(-0.5);
      return [petal.rotateY((i / 5) * PI * 2).translate(-0.25, 0.04, 0.25), 0xf4a6c4];
    }),
    ...repeat(11, (i) => {
      const reed = new ConeGeometry(0.02, 0.42 + chance(i, 9) * 0.2, 3)
        .translate(0, 0.2, 0)
        .rotateZ(chance(i, 10) * 0.4);
      const [x, z] = [-0.52 + chance(i, 11) * 0.3, -0.5 + chance(i, 12) * 0.25];
      return [reed.translate(x, 0, z), oneOf(i, 0x79b356, 0x5a9a48)];
    }),
    ...repeat(3, (i) => {
      const bulrush = new CylinderGeometry(0.032, 0.032, 0.13, 5);
      return [bulrush.translate(-0.6 + i * 0.12, 0.46 - i * 0.04, -0.52 + (i % 2) * 0.1), 0x7a4a2c];
    }),
  ],
  rocks: () => [
    mossy(rock(-0.3, -0.3, 0.56, 11, 0x918c85, 0.95), MOSS, 0.75),
    mossy(rock(0.42, -0.02, 0.4, 12, 0xa09a90), LIGHT_MOSS, 0.8),
    mossy(rock(-0.2, 0.48, 0.33, 13, 0x89847e), MOSS, 0.8),
    rock(0.4, 0.58, 0.17, 14, 0xa9a294),
    rock(0.72, 0.42, 0.11, 15),
    rock(-0.72, 0.4, 0.12, 16),
    ...[0.2, 1.3, 2.4, 3.5, 4.6, 5.6].map((turn, i): Piece => {
      const frond = new ConeGeometry(0.05, 0.32, 4).scale(1, 1, 0.3).translate(0, 0.16, 0);
      const leaning = frond.rotateZ(-0.9).rotateY(turn);
      return [leaning.translate(0.16, 0.02, 0.44), oneOf(i, 0x63a64a, 0x4f9440)];
    }),
  ],
  stones: () => [
    ...slab(-0.48, -0.42, 0.95, 0.75, 0.05, 1),
    ...slab(0.35, -0.55, 0.8, 0.45, -0.08, 2),
    ...slab(-0.58, 0.42, 0.7, 1.1, 0.1, 3),
    mossy(
      [
        rough(new BoxGeometry(0.72, 0.17, 0.36, 3, 1, 2), 0.06, 4)
          .rotateY(0.5)
          .translate(0.3, 0.09, 0.36),
        0x9a948a,
      ],
      LIGHT_MOSS,
      0.95,
    ),
    rock(0.72, -0.12, 0.11, 21),
    rock(-0.05, 0.02, 0.09, 22),
    rock(-0.12, 0.7, 0.12, 23),
  ],
};

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true });

/** The object with this id as one shape, or null if the jungle has none. */
export function createJungleObstacle(id: string): Mesh | null {
  const pieces = builders[id]?.();
  if (!pieces) return null;
  const mesh = new Mesh(join(pieces), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function join(pieces: readonly Piece[]): BufferGeometry {
  const [positions, colors]: [number[], number[]] = [[], []];
  for (const [shape, color, moss] of pieces) {
    const corners = (shape.index ? shape.toNonIndexed() : shape).getAttribute('position');
    for (let i = 0; i < corners.count; i += 3) {
      const corner = (offset: number) => new Vector3().fromBufferAttribute(corners, i + offset);
      const [a, b, c] = [corner(0), corner(1), corner(2)];
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const shown = new Color(moss && normal.y > moss.above ? moss.color : color);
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

/** A standing stone with a painted spiral. */
function slab(
  x: number,
  z: number,
  height: number,
  turn: number,
  lean: number,
  seed: number,
): Piece[] {
  const place: Place = (shape) => shape.rotateZ(lean).rotateY(turn).translate(x, 0, z);
  const stone = rough(new BoxGeometry(0.38, height, 0.2, 2, 3, 1), 0.07, seed);
  const outer = new TorusGeometry(0.085, 0.016, 4, 10, PI * 1.6);
  const inner = new TorusGeometry(0.038, 0.014, 4, 8, PI * 1.5).rotateZ(2);
  return [
    mossy([place(stone.translate(0, height / 2, 0)), 0xa39d92], LIGHT_MOSS, 0.8),
    [place(outer.translate(0, height * 0.64, 0.125)), 0xc4573a],
    [place(inner.translate(0, height * 0.64, 0.125)), 0xc4573a],
  ];
}
