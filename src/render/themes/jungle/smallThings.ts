import {
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Vector3,
} from 'three';
import type { MapDef } from '../../../sim/types';
import type { Facets, Part } from '../../bake';
import { Blocks } from '../../blocks';
import { rand } from '../../noise';
import { bakeLight } from '../../stage';
import type { DirtRoad } from './dirtRoad';
import { tilesOutside } from './jungleFloor';
import { playableArea } from './jungleLayout';

type SmallThing = 'tuft' | 'pebble' | 'fern' | 'leaf';

interface Look {
  /** Its shape. White parts get the colour of the single thing. */
  readonly parts: readonly Part[];
  readonly colors: readonly number[];
  /** Lit like the ground, so that thin blades do not turn dark. */
  readonly soft?: true;
}

const looks: Record<SmallThing, Look> = {
  tuft: { parts: around(6, blade), colors: [0x5f9640, 0x79ad4e, 0x9cbf60], soft: true },
  fern: { parts: around(8, frond), colors: [0x4f9440, 0x63a64a], soft: true },
  pebble: {
    parts: [
      [new IcosahedronGeometry(0.06, 0).scale(1.2, 0.65, 0.9).translate(0, 0.018, 0), 0xffffff],
    ],
    colors: [0x9a958a, 0xb0a998, 0x857f78, 0xb99f7c],
  },
  leaf: {
    parts: [
      [halfLeaf(-1.25), 0xffffff],
      [halfLeaf(1.25 + Math.PI), 0xd8d0c0],
    ],
    colors: [0xc98a3c, 0xb5652f, 0xd9b04a, 0x9b9a45],
  },
};

/** What grows and lies all over the jungle floor, and what crowds the edge of the clearing. */
const layers = [
  { mix: { fern: 0.35, leaf: 0.8, tuft: 1.2, pebble: 0.3 }, near: 0.3, far: 9, scale: 1 },
  { mix: { fern: 2.6, tuft: 9, pebble: 3, leaf: 2 }, near: 0.1, far: 0.95, scale: 1.15 },
] as const;
/** They are in the shade of the jungle. */
const BRIGHTNESS = 0.8;

/** Small plants, stones and leaves on the ground around a map, but not on the road or in the village. */
export function createUndergrowth(map: MapDef, road: DirtRoad): Group {
  const { left, right, top, bottom } = playableArea(map);
  const blocks = new Blocks();
  for (const [kind, name] of (Object.keys(looks) as SmallThing[]).entries()) {
    const { colors } = looks[name];
    const shape = lit(looks[name]);
    for (const [layer, { mix, near, far, scale }] of layers.entries()) {
      const [width, height] = [right - left + 2 * far, bottom - top + 2 * far];
      const seed = 500 + layer * 20 + kind;
      for (let i = 0; i < mix[name] * width * height; i++) {
        const chance = (choice: number) => rand(i, choice, seed);
        const x = left - far + chance(1) * width;
        const z = top - far + chance(2) * height;
        const out = tilesOutside(map, x, z);
        if (out < near || out > far || road.edge(x, z) < 0.15) continue;
        const size = (0.8 + chance(4) * 0.6) * scale;
        const color = colors[Math.floor(chance(6) * colors.length)];
        blocks.add(shape, {
          x,
          z,
          width: size,
          height: size,
          turn: chance(5) * Math.PI * 2,
          tint: new Color(color).multiplyScalar(BRIGHTNESS),
        });
      }
    }
  }
  return new Group().add(...blocks.build({ flat: true }));
}

/** Its shape with the light worked in. Copies are turned later, but that hardly shows. */
function lit({ parts, soft }: Look): Facets {
  const [positions, colors]: [number[], number[]] = [[], []];
  for (const [shape, color] of parts) {
    const part = shape.index ? shape.toNonIndexed() : shape;
    part.computeVertexNormals();
    const [corners, normals] = [part.getAttribute('position'), part.getAttribute('normal')];
    for (let i = 0; i < corners.count; i++) {
      const normal = new Vector3().fromBufferAttribute(normals, i);
      // Nobody sees the bottom of a stone.
      if (!soft && normal.y < -0.3) continue;
      positions.push(corners.getX(i), corners.getY(i), corners.getZ(i));
      const light = bakeLight(new Color(color), soft ? new Vector3(0, 1, 0) : normal);
      colors.push(...light.toArray());
    }
  }
  return { positions, colors };
}

function around(count: number, make: (turn: number, i: number) => Part): Part[] {
  return Array.from({ length: count }, (_, i) => make((i / count) * Math.PI * 2, i));
}

function blade(turn: number, i: number): Part {
  const shape = pointed(0.016, 0.13 + (i % 3) * 0.035).rotateZ(-0.25 - (i % 2) * 0.25);
  return [shape.translate(0.015, 0, 0).rotateY(turn + i * 0.4), 0xffffff];
}

function frond(turn: number, i: number): Part {
  const shape = pointed(0.04, 0.27).rotateZ(-0.95 - (i % 2) * 0.25);
  return [shape.rotateY(turn), i % 2 === 0 ? 0xd8e8c8 : 0xffffff];
}

/** An upright triangle that is wide along z. */
function pointed(halfWidth: number, height: number): BufferGeometry {
  const corners = [0, 0, -halfWidth, 0, 0, halfWidth, 0, height, 0];
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(corners, 3));
}

function halfLeaf(fold: number): BufferGeometry {
  const half = new CircleGeometry(0.06, 4, 0, Math.PI).scale(1.15, 0.6, 1);
  return half.rotateX(fold).translate(0, 0.015, 0);
}
