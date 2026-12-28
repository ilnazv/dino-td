import {
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  OctahedronGeometry,
  Vector3,
} from 'three';
import { tilesFromRiver } from '../../../sim/river';
import type { MapDef } from '../../../sim/types';
import type { Facets, Part } from '../../bake';
import { Blocks } from '../../blocks';
import { mix as mixed, rand } from '../../noise';
import { bakeLight } from '../../stage';
import type { DirtRoad } from './dirtRoad';
import { inHut, playableArea, tilesOutside } from './jungleLayout';
import { type Land, landAt, theJungle } from './land';
import type { Sight } from './sights';

export type SmallThing =
  'tuft' | 'pebble' | 'fern' | 'leaf' | 'daisy' | 'bloom' | 'clover' | 'twig' | 'mushroom' | 'bone';

interface Look {
  /** Its shape. White parts get the colour of the single thing. */
  readonly parts: readonly Part[];
  readonly colors: readonly number[];
  /** Lit like the ground, so that thin blades do not turn dark. */
  readonly soft?: true;
}

export const looks: Record<SmallThing, Look> = {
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
  daisy: { parts: flower(0.1, 6, 0.028, 0xf2c230), colors: [0xffffff, 0xfff6df], soft: true },
  bloom: {
    parts: flower(0.15, 5, 0.038, 0xffe9a0),
    colors: [0xf5c93b, 0xe87ea6, 0xa77bd8, 0xf0925a],
    soft: true,
  },
  clover: { parts: around(7, cloverLeaf), colors: [0x5b9a48, 0x6faa50], soft: true },
  twig: {
    parts: [
      [stick(0.36, 0.015).translate(0, 0.018, 0), 0xffffff],
      [stick(0.14, 0.009).translate(0.07, 0.018, 0).rotateY(0.7), 0xffffff],
    ],
    colors: [0x7a5534, 0x8e6843],
  },
  mushroom: {
    parts: [...mushroom(0, 0, 1), ...mushroom(0.075, 0.035, 0.65)],
    colors: [0xd0503c, 0xd98a45],
  },
  bone: {
    parts: [
      [stick(0.2, 0.02).translate(0, 0.03, 0), 0xffffff],
      ...[-1, 1].flatMap((end) => [-1, 1].map((side): Part => knuckle(end, side))),
    ],
    colors: [0xf1e8d2],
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
export function createUndergrowth(
  map: MapDef,
  road: DirtRoad,
  country = theJungle,
  sights: readonly Sight[] = [],
): Group {
  const { left, right, top, bottom } = playableArea(map);
  const blocks = new Blocks();
  const names = ['tuft', 'pebble', 'fern', 'leaf'] as const;
  for (const [kind, name] of names.entries()) {
    const shape = lit(looks[name]);
    for (const [layer, { mix, near, far, scale }] of layers.entries()) {
      const [width, height] = [right - left + 2 * far, bottom - top + 2 * far];
      const seed = 500 + layer * 20 + kind;
      for (let i = 0; i < mix[name] * width * height; i++) {
        const chance = (choice: number) => rand(i, choice, seed);
        const x = left - far + chance(1) * width;
        const z = top - far + chance(2) * height;
        const out = tilesOutside(map, x, z);
        if (out < near || out > far || road.edge(x, z) < 0.15 || inHut(map, x, z)) continue;
        if (tilesFromRiver(map, { x, y: z }) < 0.25) continue;
        if (sights.some((sight) => Math.hypot(x - sight.x, z - sight.z) < sight.radius)) continue;
        const land = landAt(country, x, z, chance(7));
        if ((name === 'leaf' || name === 'fern') && chance(9) >= land.litter[name]) continue;
        const colors = colorsOf(name, land);
        const sun = mixed(country.from.sun, country.to.sun, country.share(x, z));
        const size = (0.8 + chance(4) * 0.6) * scale;
        const color = colors[Math.floor(chance(6) * colors.length)];
        blocks.add(shape, {
          x,
          z,
          width: size,
          height: size,
          turn: chance(5) * Math.PI * 2,
          tint: new Color(color).multiplyScalar(BRIGHTNESS + (1 - BRIGHTNESS) * sun),
        });
      }
    }
  }
  return new Group().add(...blocks.build({ flat: true }));
}

/** The colours that a small thing can have in a land. */
export function colorsOf(name: SmallThing, { tufts, pebbles }: Land): readonly number[] {
  if (name === 'tuft') return tufts;
  return name === 'pebble' ? pebbles : looks[name].colors;
}

/** Its shape with the light worked in. Copies are turned later, but that hardly shows. */
export function lit({ parts, soft }: Look): Facets {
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

/** Petals are flat: they are too small to tell. */
function flower(stem: number, petals: number, size: number, heart: number): Part[] {
  return [
    [pointed(0.01, stem), 0x5c8f3e],
    ...around(petals, (turn) => [
      new CircleGeometry(1, 4)
        .scale(size, size * 0.62, 1)
        .rotateX(-Math.PI / 2)
        .translate(size * 1.05, stem, 0)
        .rotateY(turn),
      0xffffff,
    ]),
    [
      new CircleGeometry(size * 0.6, 5).rotateX(-Math.PI / 2).translate(0, stem + size * 0.3, 0),
      heart,
    ],
  ];
}

function cloverLeaf(turn: number, i: number): Part {
  const leaf = new CircleGeometry(0.035, 5).rotateX(-Math.PI / 2);
  return [
    leaf.translate(0.05 + (i % 3) * 0.035, 0.02 + (i % 2) * 0.015, 0).rotateY(turn),
    0xffffff,
  ];
}

function stick(length: number, radius: number): BufferGeometry {
  return new CylinderGeometry(radius, radius, length, 4, 1, true).rotateZ(Math.PI / 2);
}

function mushroom(x: number, z: number, size: number): Part[] {
  const [foot, cap] = [0.08 * size, 0.06 * size];
  return [
    [
      new CylinderGeometry(0.018 * size, 0.024 * size, foot, 5, 1, true).translate(x, foot / 2, z),
      0xf0e4c8,
    ],
    [new ConeGeometry(0.062 * size, cap, 7, 1, true).translate(x, foot + cap / 2, z), 0xffffff],
  ];
}

function knuckle(end: number, side: number): Part {
  return [new OctahedronGeometry(0.032).translate(end * 0.11, 0.03, side * 0.022), 0xffffff];
}
