import {
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
} from 'three';
import type { EnemyKind } from '../sim/types';
import type { Part } from './bake';
import { VILLAGE } from './jungleLayout';

const WOOD = 0x8a5a34;
const DARK_WOOD = 0x6e4e32;
const HIDE = 0xc49a6c;
const STRAW = 0xd9b45c;
const STONE = 0x9a9a8c;
const DIRT = 0xb48f60;
const SHADE = 0x35592f;
const DARK = 0x3a281c;

/** Tiles between the middle of the road and each side of the gate. */
const GATE = 0.95;
const POST_SPACING = 0.36;
/** Tiles from the end of the path, tiles aside, size, and which way the door faces, in radians. */
const huts = [
  [4.3, -2.5, 1.1, -0.5],
  [7, -2.3, 1.25, -0.8],
  [4.4, 2.6, 0.95, 0.9],
  [7.1, 2.7, 1.1, 0.5],
] as const;
const baskets = [
  [3.1, -1.35, 0xd9482f],
  [3.55, -1.6, 0xe8a33a],
  [3.1, 1.4, 0xe8a33a],
  [3.6, 1.6, 0x9b59a8],
] as const;
/** Something that dinos can break, in tiles from the end of the path and aside from the road. */
export interface Breakable {
  readonly x: number;
  readonly z: number;
  /** Tiles that the dust covers when it breaks. */
  readonly size: number;
  /** Its shapes: whole first, and then after each time it is broken. */
  readonly states: readonly (() => Part[])[];
  /** Where a dino stands to attack it. */
  readonly from: { readonly x: number; readonly z: number };
  /** What a small dino carries off, which leaves only `crumbs` behind. */
  readonly loot?: { readonly load: () => Part[]; readonly crumbs: () => Part[] };
}

const allHuts = huts.map(([x, z, size, turn]): Breakable => {
  const place = (shape: BufferGeometry) =>
    shape.rotateY(turn).scale(size, size, size).translate(x, 0, z);
  const build = (parts: () => Part[]) => () =>
    parts().map(([shape, color]): Part => [place(shape), color]);
  const from = { x, z: Math.sign(z) * (Math.abs(z) - size * 0.75 - 0.75) };
  return { x, z, size, from, states: [build(hut), build(hutWithoutRoof), build(hutRuin)] };
});
const campfire: Breakable = {
  x: 5.1,
  z: 0.95,
  size: 0.5,
  from: { x: 5.1, z: 0.1 },
  states: [() => fire(true), () => fire(false)],
};

const allBaskets = baskets.map(
  ([x, z, fruit]): Breakable => ({
    x,
    z,
    size: 0.4,
    from: { x, z: Math.sign(z) * (Math.abs(z) - 0.75) },
    states: [() => basket(x, z, fruit), () => spilledBasket(x, z, fruit)],
    loot: { load: () => basket(0, 0, fruit), crumbs: () => crumbs(x, z, fruit) },
  }),
);
const wall: readonly Breakable[] = [
  ...[1, -1, 3, -3, 5, -5].map(fenceSection),
  {
    x: VILLAGE.near,
    z: 0,
    size: 0.9,
    from: { x: VILLAGE.near - 0.5, z: 0 },
    states: [() => gate(true), () => gate(false)],
  },
];

/** Everything that can break, in the order that dinos choose it once their favorites are gone. */
export const breakables: readonly Breakable[] = [...allBaskets, ...wall, ...allHuts, campfire];
export const favorites: Readonly<Record<EnemyKind, readonly Breakable[]>> = {
  compy: allBaskets,
  raptor: wall,
  triceratops: allHuts,
};

/** Trodden earth between the huts. */
export function ground(): Part {
  const shape = new CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(2.5, 1, 2.1);
  return [shape.translate(5.4, 0.005, 0), DIRT];
}

/** Two posts and their rail. `first` counts posts from the gate, and is negative on the left. */
function fenceSection(first: number): Breakable {
  const x = VILLAGE.near;
  const flank = Math.sign(first);
  const [a, b] = [0, 1].map((i) => flank * (GATE + POST_SPACING * (Math.abs(first) + i))) as [
    number,
    number,
  ];
  const z = (a + b) / 2;
  const rail = (tilt: number, y: number): Part => [
    new BoxGeometry(0.06, 0.07, POST_SPACING * 2).rotateX(tilt).translate(x + 0.1, y, z),
    DARK_WOOD,
  ];
  const height = (at: number) => 0.55 + 0.1 * Math.abs(Math.sin(at * 7));
  return {
    x,
    z,
    size: 0.5,
    from: { x: x + 0.25, z: z - flank * 0.7 },
    states: [
      () => [...post(x, a, height(a), 0.1), ...post(x, b, height(b), 0.1), rail(0, 0.36)],
      () => [
        stump(x, a, 0.2, 0.1),
        stump(x, b, 0.12, 0.1),
        log(x + 0.4, a, 0.5, 0.09, 0.4),
        log(x + 0.35, b, 0.45, 0.09, -0.7),
        rail(0.35, 0.12),
      ],
    ],
  };
}

function gate(stands: boolean): Part[] {
  const x = VILLAGE.near;
  const beam = new BoxGeometry(0.14, 0.14, GATE * 2 + 0.5);
  if (stands) {
    return [
      ...post(x, -GATE, 1.5, 0.12),
      ...post(x, GATE, 1.5, 0.12),
      [beam.translate(x, 1.45, 0), DARK_WOOD],
    ];
  }
  // The beam lies beside the road, so that dinos do not walk through it.
  return [
    stump(x, -GATE, 0.8, 0.12),
    stump(x, GATE, 0.3, 0.12),
    [beam.rotateY(1.5).translate(x + 1.35, 0.07, -GATE), DARK_WOOD],
    log(x + 0.7, GATE + 0.05, 0.9, 0.11, 0.15),
  ];
}

function stump(x: number, z: number, height: number, radius: number): Part {
  const shape = new CylinderGeometry(radius * 0.7, radius, height, 5);
  return [shape.translate(x, height / 2, z), WOOD];
}

/** A post lying on the ground. */
function log(x: number, z: number, length: number, radius: number, turn: number): Part {
  const shape = new CylinderGeometry(radius, radius, length, 5).rotateZ(Math.PI / 2).rotateY(turn);
  return [shape.translate(x, radius, z), WOOD];
}

function post(x: number, z: number, height: number, radius: number): Part[] {
  return [
    [new CylinderGeometry(radius, radius, height, 5).translate(x, height / 2, z), WOOD],
    [new ConeGeometry(radius, 0.18, 5).translate(x, height + 0.09, z), STRAW],
  ];
}

function hut(): Part[] {
  const pole = (lean: number) =>
    new CylinderGeometry(0.025, 0.025, 0.4, 4).rotateZ(lean).translate(0, 1.3, 0);
  return [
    ...hutWalls(),
    [new ConeGeometry(0.98, 0.8, 9).translate(0, 0.88, 0), STRAW],
    [pole(0.5), DARK_WOOD],
    [pole(-0.5), DARK_WOOD],
  ];
}

function hutWalls(): Part[] {
  return [
    [hutFloor(1.05), SHADE],
    [new CylinderGeometry(0.66, 0.72, 0.55, 9).translate(0, 0.27, 0), HIDE],
    [new BoxGeometry(0.1, 0.44, 0.36).translate(0.68, 0.22, 0), DARK],
  ];
}

function hutFloor(radius: number): BufferGeometry {
  return new CircleGeometry(radius, 10).rotateX(-Math.PI / 2).translate(0.1, 0.01, 0);
}

/** Its roof has slid off and leans against it, so that its dark inside shows. */
function hutWithoutRoof(): Part[] {
  const roof = new ConeGeometry(0.8, 0.5, 9).rotateZ(0.75).translate(-0.62, 0.42, 0.25);
  const rafter = (turn: number) =>
    new CylinderGeometry(0.03, 0.03, 1, 4).rotateZ(1.1).translate(0.1, 0.72, 0).rotateY(turn);
  return [
    ...hutWalls(),
    [new CircleGeometry(0.62, 9).rotateX(-Math.PI / 2).translate(0, 0.555, 0), DARK],
    [roof, STRAW],
    [rafter(0.4), DARK_WOOD],
    [rafter(2.3), DARK_WOOD],
  ];
}

function hutRuin(): Part[] {
  const wall = (start: number, height: number): Part => {
    const shape = new CylinderGeometry(0.7, 0.72, height, 4, 1, false, start, 1.5);
    return [shape.translate(0, height / 2, 0), HIDE];
  };
  return [
    [hutFloor(1.05), SHADE],
    [hutFloor(0.8).translate(-0.1, 0.01, 0), DARK],
    wall(3, 0.3),
    wall(5.2, 0.18),
    [new ConeGeometry(0.75, 0.22, 7).rotateZ(0.12).translate(0.35, 0.12, 0.3), STRAW],
    log(-0.2, 0.1, 1.1, 0.05, 0.6),
    log(0.1, -0.4, 0.9, 0.05, -0.5),
  ];
}

function fire(burns: boolean): Part[] {
  const { x, z } = campfire;
  const stones = Array.from({ length: 7 }, (_, i): Part => {
    const angle = (i * 2 * Math.PI) / 7;
    const reach = burns ? 0.34 : 0.3 + 0.12 * (i % 3);
    const at = [x + Math.cos(angle) * reach, 0.05, z + Math.sin(angle) * reach] as const;
    return [new IcosahedronGeometry(0.11, 0).translate(...at), STONE];
  });
  if (!burns) return [...stones, [new ConeGeometry(0.26, 0.1, 7).translate(x, 0.05, z), DARK]];
  return [
    ...stones,
    [new ConeGeometry(0.2, 0.55, 5).translate(x, 0.27, z), 0xff8a2a],
    [new ConeGeometry(0.11, 0.36, 5).translate(x + 0.1, 0.24, z + 0.1), 0xffd84a],
  ];
}

function basket(x: number, z: number, fruit: number): Part[] {
  const spots = [
    [0, 0.34, 0],
    [0.11, 0.29, 0.06],
    [-0.09, 0.29, 0.1],
    [0.02, 0.29, -0.12],
  ] as const;
  return [
    [new CylinderGeometry(0.23, 0.17, 0.27, 8).translate(x, 0.135, z), HIDE],
    ...spots.map(([dx, dy, dz]): Part => {
      return [new IcosahedronGeometry(0.1, 0).translate(x + dx, dy, z + dz), fruit];
    }),
  ];
}

function crumbs(x: number, z: number, fruit: number): Part[] {
  const flat = () => new IcosahedronGeometry(0.1, 0).scale(1, 0.4, 1);
  return [
    [flat().translate(x, 0.04, z), fruit],
    [flat().translate(x + 0.25, 0.04, z + 0.12), fruit],
  ];
}

/** Lying on its side and empty, with one trampled fruit left. */
function spilledBasket(x: number, z: number, fruit: number): Part[] {
  const lying = (shape: BufferGeometry) =>
    shape
      .rotateZ(-Math.PI / 2)
      .rotateY(-0.5)
      .translate(x, 0.2, z);
  return [
    [lying(new CylinderGeometry(0.23, 0.17, 0.27, 8)), HIDE],
    [lying(new CylinderGeometry(0.19, 0.19, 0.01, 8).translate(0, 0.136, 0)), DARK],
    [new IcosahedronGeometry(0.1, 0).scale(1, 0.4, 1).translate(x + 0.4, 0.04, z + 0.1), fruit],
  ];
}

export function villager(clothes: number): Part[] {
  return [
    [new CylinderGeometry(0.09, 0.16, 0.36, 6).translate(0, 0.18, 0), clothes],
    [new IcosahedronGeometry(0.12, 1).translate(0, 0.46, 0), 0xc98d62],
    [new IcosahedronGeometry(0.115, 0).translate(-0.03, 0.53, -0.03), DARK],
  ];
}
