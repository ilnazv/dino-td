import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import type { MapDef } from '../sim/types';
import { bake, type Part } from './bake';
import { exitOf, GROUND_LEVEL, VILLAGE } from './jungleLayout';

const WOOD = 0x8a5a34;
const DARK_WOOD = 0x6e4e32;
const HIDE = 0xc49a6c;
const STRAW = 0xd9b45c;
const STONE = 0x9a9a8c;
const DIRT = 0xb48f60;
const SHADE = 0x35592f;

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
const villagers = [
  [5, -1.3, 0x4f7fa8],
  [6.9, 0.95, 0xa8483a],
  [6.3, -1.05, 0x7a8f3c],
] as const;

/**
 * The village that the dinos are after, where the road leaves the map. It is built facing +x from the
 * end of the path and then turned to the road's direction.
 */
export function createVillage(map: MapDef): Mesh {
  const { x, y, heading } = exitOf(map);
  const parts = [
    ground(),
    ...fence(),
    ...huts.flatMap(hut),
    ...campfire(5.1, 0.95),
    ...baskets.flatMap(basket),
    ...villagers.flatMap(villager),
  ];
  for (const [shape] of parts) shape.rotateY(-heading).translate(x, GROUND_LEVEL, y);
  const { positions, colors } = bake(parts);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Mesh(shape, new MeshBasicMaterial({ vertexColors: true }));
}

/** Trodden earth between the huts. */
function ground(): Part {
  const shape = new CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(2.5, 1, 2.1);
  return [shape.translate(5.4, 0.005, 0), DIRT];
}

/** Pointed posts along the side of the map, with a gate over the road. */
function fence(): Part[] {
  const { near, side } = VILLAGE;
  const parts: Part[] = [];
  for (const flank of [-1, 1]) {
    for (let aside = GATE + POST_SPACING; aside <= side; aside += POST_SPACING) {
      const height = 0.55 + 0.1 * Math.abs(Math.sin(aside * 7));
      parts.push(...post(near, flank * aside, height, 0.1));
    }
    const length = side - GATE;
    const rail = new BoxGeometry(0.06, 0.07, length);
    parts.push([rail.translate(near + 0.1, 0.36, flank * (GATE + length / 2)), DARK_WOOD]);
    parts.push(...post(near, flank * GATE, 1.5, 0.12));
  }
  parts.push([new BoxGeometry(0.14, 0.14, GATE * 2 + 0.5).translate(near, 1.45, 0), DARK_WOOD]);
  return parts;
}

function post(x: number, z: number, height: number, radius: number): Part[] {
  return [
    [new CylinderGeometry(radius, radius, height, 5).translate(x, height / 2, z), WOOD],
    [new ConeGeometry(radius, 0.18, 5).translate(x, height + 0.09, z), STRAW],
  ];
}

function hut([x, z, size, turn]: (typeof huts)[number]): Part[] {
  const place = (shape: BufferGeometry) =>
    shape.rotateY(turn).scale(size, size, size).translate(x, 0, z);
  const pole = (lean: number) =>
    new CylinderGeometry(0.025, 0.025, 0.4, 4).rotateZ(lean).translate(0, 1.3, 0);
  return [
    [place(new CircleGeometry(1.05, 10).rotateX(-Math.PI / 2).translate(0.1, 0.01, 0)), SHADE],
    [place(new CylinderGeometry(0.66, 0.72, 0.55, 9).translate(0, 0.27, 0)), HIDE],
    [place(new ConeGeometry(0.98, 0.8, 9).translate(0, 0.88, 0)), STRAW],
    [place(new BoxGeometry(0.1, 0.44, 0.36).translate(0.68, 0.22, 0)), 0x3a281c],
    [place(pole(0.5)), DARK_WOOD],
    [place(pole(-0.5)), DARK_WOOD],
  ];
}

function campfire(x: number, z: number): Part[] {
  const stones = Array.from({ length: 7 }, (_, i): Part => {
    const angle = (i * 2 * Math.PI) / 7;
    const at = [x + Math.cos(angle) * 0.34, 0.05, z + Math.sin(angle) * 0.34] as const;
    return [new IcosahedronGeometry(0.11, 0).translate(...at), STONE];
  });
  return [
    ...stones,
    [new ConeGeometry(0.2, 0.55, 5).translate(x, 0.27, z), 0xff8a2a],
    [new ConeGeometry(0.11, 0.36, 5).translate(x + 0.1, 0.24, z + 0.1), 0xffd84a],
  ];
}

function basket([x, z, fruit]: (typeof baskets)[number]): Part[] {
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

function villager([x, z, clothes]: (typeof villagers)[number]): Part[] {
  return [
    [new CylinderGeometry(0.09, 0.16, 0.36, 6).translate(x, 0.18, z), clothes],
    [new IcosahedronGeometry(0.12, 1).translate(x, 0.46, z), 0xc98d62],
    [new IcosahedronGeometry(0.115, 0).translate(x - 0.03, 0.53, z - 0.03), 0x3a281c],
  ];
}
