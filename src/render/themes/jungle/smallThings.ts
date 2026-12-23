import {
  type BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  FrontSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MapDef } from '../../../sim/types';
import { rand } from '../../noise';
import type { DirtRoad } from './dirtRoad';
import { tilesOutside } from './jungleFloor';
import { playableArea } from './jungleLayout';

export type SmallThing = 'tuft' | 'pebble' | 'fern' | 'leaf';
/** How many of each there are to a tile, on average. */
export type Mix = Partial<Record<SmallThing, number>>;

interface Look {
  /** Its shape. White parts get the colour of the single thing. */
  readonly parts: () => BufferGeometry[];
  readonly colors: readonly number[];
  /** Lit almost like the ground, so that thin blades do not turn dark. */
  readonly soft?: true;
}

const looks: Record<SmallThing, Look> = {
  tuft: {
    parts: () => around(6, blade),
    colors: [0x5f9640, 0x79ad4e, 0x9cbf60],
    soft: true,
  },
  fern: {
    parts: () => around(8, frond),
    colors: [0x4f9440, 0x63a64a],
    soft: true,
  },
  pebble: {
    parts: () => [
      paint(new IcosahedronGeometry(0.06, 0).scale(1.2, 0.65, 0.9).translate(0, 0.018, 0)),
    ],
    colors: [0x9a958a, 0xb0a998, 0x857f78, 0xb99f7c],
  },
  leaf: {
    parts: () => [halfLeaf(-1.25, 0xffffff), halfLeaf(1.25 + Math.PI, 0xd8d0c0)],
    colors: [0xc98a3c, 0xb5652f, 0xd9b04a, 0x9b9a45],
  },
};

/** What grows and lies all over the jungle floor, and what crowds the edge of the clearing. */
const layers = [
  { mix: { fern: 0.35, leaf: 0.8, tuft: 1.2, pebble: 0.3 }, near: 0.3, far: 9, scale: 1 },
  { mix: { fern: 2.6, tuft: 9, pebble: 3, leaf: 2 }, near: 0.1, far: 0.95, scale: 1.15 },
] as const;

/** Small plants, stones and leaves on the ground around a map, but not on the road or in the village. */
export function createUndergrowth(map: MapDef, road: DirtRoad): Group {
  const group = new Group();
  const { left, right, top, bottom } = playableArea(map);
  const names = Object.keys(looks) as SmallThing[];
  for (const [layer, { mix, near, far, scale }] of layers.entries()) {
    const [width, height] = [right - left + 2 * far, bottom - top + 2 * far];
    for (const [kind, name] of names.entries()) {
      const seed = 500 + layer * 20 + kind;
      const spots: Spot[] = [];
      for (let i = 0; i < mix[name] * width * height; i++) {
        const x = left - far + rand(i, 1, seed) * width;
        const y = top - far + rand(i, 2, seed) * height;
        const out = tilesOutside(map, x, y);
        if (out < near || out > far || road.edge(x, y) < 0.15) continue;
        const size = (0.8 + rand(i, 4, seed) * 0.6) * scale;
        const turn = rand(i, 5, seed) * Math.PI * 2;
        spots.push({ x, y, size, turn, tint: rand(i, 6, seed), shade: 0.8 });
      }
      group.add(scatter(name, spots));
    }
  }
  return group;
}

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Radians. */
  readonly turn: number;
  /** Which of its colours it has, from 0 to 1. */
  readonly tint: number;
  /** Brightness. */
  readonly shade: number;
}

function scatter(name: SmallThing, spots: readonly Spot[]): InstancedMesh {
  const { parts, colors, soft } = looks[name];
  const shape = mergeGeometries(parts());
  if (soft) faceUp(shape);
  const material = new MeshLambertMaterial({
    vertexColors: true,
    flatShading: !soft,
    side: soft ? FrontSide : DoubleSide,
  });
  const mesh = new InstancedMesh(shape, material, spots.length);
  const [at, turned, scale] = [new Vector3(), new Quaternion(), new Vector3()];
  spots.forEach(({ x, y, size, turn, tint, shade }, i) => {
    turned.setFromEuler(new Euler(0, turn, 0));
    const matrix = new Matrix4().compose(at.set(x, 0, y), turned, scale.setScalar(size));
    const color = colors[Math.min(colors.length - 1, Math.floor(tint * colors.length))];
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new Color(color).multiplyScalar(shade));
  });
  mesh.receiveShadow = true;
  return mesh;
}

function faceUp(shape: BufferGeometry): void {
  const normals = shape.getAttribute('normal');
  for (let i = 0; i < normals.count; i++) {
    const normal = new Vector3().fromBufferAttribute(normals, i).multiplyScalar(0.4);
    normal.setY(normal.y + 1).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
}

function around(count: number, make: (turn: number, i: number) => BufferGeometry) {
  return Array.from({ length: count }, (_, i) => make((i / count) * Math.PI * 2, i));
}

function blade(turn: number, i: number): BufferGeometry {
  const height = 0.13 + (i % 3) * 0.035;
  return paint(
    new ConeGeometry(0.018, height, 3, 1, true)
      .scale(1, 1, 0.45)
      .translate(0, height / 2, 0)
      .rotateZ(-0.25 - (i % 2) * 0.25)
      .translate(0.015, 0, 0)
      .rotateY(turn + i * 0.4),
  );
}

function frond(turn: number, i: number): BufferGeometry {
  return paint(
    new ConeGeometry(0.04, 0.27, 4, 1, true)
      .scale(1, 1, 0.25)
      .translate(0, 0.135, 0)
      .rotateY(Math.PI / 2)
      .rotateZ(-0.95 - (i % 2) * 0.25)
      .rotateY(turn),
    i % 2 === 0 ? 0xd8e8c8 : 0xffffff,
  );
}

function halfLeaf(fold: number, color: number): BufferGeometry {
  const half = new CircleGeometry(0.06, 4, 0, Math.PI).scale(1.15, 0.6, 1);
  return paint(half.rotateX(fold).translate(0, 0.015, 0), color);
}

/** Gives a part one colour, and makes it ready to join others. */
function paint(shape: BufferGeometry, color = 0xffffff): BufferGeometry {
  const part = shape.index ? shape.toNonIndexed() : shape;
  part.deleteAttribute('uv');
  part.computeVertexNormals();
  const { r, g, b } = new Color(color);
  const colors = Array.from({ length: part.getAttribute('position').count }, () => [r, g, b]);
  return part.setAttribute('color', new Float32BufferAttribute(colors.flat(), 3));
}
