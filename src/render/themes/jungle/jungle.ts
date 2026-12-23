import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import type { MapDef } from '../../../sim/types';
import { bake, type Facets, type Part } from '../../bake';
import { bakeLight } from '../../stage';
import { dirtRoad } from './dirtRoad';
import { createJungleFloor, FLOOR } from './jungleFloor';
import { type PlantKind, plantJungle } from './jungleLayout';
import { createUndergrowth } from './smallThings';

/** What shows between the trees. As the sky colour of the scene it costs nothing to draw. */
export const floorColor = bakeLight(FLOOR, new Vector3(0, 1, 0));

/** Three.js skips blocks of jungle that are off the screen. This is their width in tiles. */
const BLOCK_SIZE = 8;

/** Plants 1 high whose leaves reach 1 from the middle. */
const shapes: Record<PlantKind, readonly Part[]> = {
  broad: [
    [trunk(0.6, 0.12), 0x6e4e32],
    [leafBall(0.78, 0, 0.72, 0, 0.27, 1), 0x3f8a3a],
    [leafBall(0.52, 0.44, 0.58, 0.3, 0.17), 0x4f9a40],
    [leafBall(0.46, -0.4, 0.6, 0.36, 0.16), 0x357a36],
  ],
  tall: [
    [trunk(0.8, 0.1), 0x7a5a3a],
    [leafBall(0.75, 0, 0.84, 0, 0.16, 1), 0x5aa045],
    [leafBall(0.55, 0.2, 0.66, 0.15, 0.12), 0x46893c],
  ],
  palm: [[trunk(0.85, 0.09), 0x9a7448], ...leaves(7, 0.86, 0.35, 0x6cb04a)],
  bush: [
    [leafBall(0.8, 0, 0.45, 0, 0.55), 0x4a8f3c],
    [leafBall(0.5, 0.5, 0.3, 0.3, 0.35), 0x5ba447],
  ],
  fern: leaves(7, 0.15, -0.7, 0x74b84c),
  rock: [[new IcosahedronGeometry(1, 0).scale(1, 0.8, 0.8).rotateY(0.6), 0x8b8a7e]],
};

const plantKinds = Object.keys(shapes) as PlantKind[];

/** The jungle around a map, with a road leading into it from both ends of the path. */
export function createJungle(map: MapDef): Group {
  const jungle = new Group();
  const baked = new Map(plantKinds.map((kind) => [kind, bake(shapes[kind])]));
  const blocks = new Map<string, Facets>();
  // Plants nearest the camera come first, so that what they hide is skipped quickly.
  const plants = plantJungle(map).sort((a, b) => b.x + b.z - a.x - a.z);
  for (const { kind, x, z, height, radius, shade } of plants) {
    const key = `${Math.floor(x / BLOCK_SIZE)},${Math.floor(z / BLOCK_SIZE)}`;
    const block = blocks.get(key) ?? { positions: [], colors: [] };
    blocks.set(key, block);
    const plant = baked.get(kind);
    if (!plant) continue;
    for (let i = 0; i < plant.positions.length; i += 3) {
      const [px = 0, py = 0, pz = 0] = plant.positions.slice(i, i + 3);
      block.positions.push(x + px * radius, py * height, z + pz * radius);
    }
    for (const color of plant.colors) block.colors.push(color * shade);
  }
  const material = new MeshBasicMaterial({ vertexColors: true });
  for (const { positions, colors } of blocks.values()) {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
    jungle.add(new Mesh(shape, material));
  }

  const floor = createJungleFloor(map, plants);
  const undergrowth = createUndergrowth(map, dirtRoad(map));
  // Drawn last, so that no time goes into parts that the map or the trees cover.
  floor.renderOrder = 1;
  return jungle.add(floor, undergrowth);
}

function trunk(height: number, radius: number): BufferGeometry {
  return new CylinderGeometry(radius * 0.7, radius, height, 5).translate(0, height / 2, 0);
}

function leafBall(
  radius: number,
  x: number,
  y: number,
  z: number,
  high: number,
  detail = 0,
): BufferGeometry {
  return new IcosahedronGeometry(1, detail).scale(radius, high, radius).translate(x, y, z);
}

/** Pointed leaves spreading from one spot. A positive `droop` hangs them down. */
function leaves(count: number, y: number, droop: number, color: number): Part[] {
  return Array.from({ length: count }, (_, i) => [
    new ConeGeometry(0.17, 1, 4)
      .scale(1, 1, 0.3)
      .translate(0, 0.5, 0)
      .rotateX(Math.PI / 2 + droop)
      .scale(1, 0.6, 1)
      .rotateY((i * 2 * Math.PI) / count)
      .translate(0, y, 0),
    color,
  ]);
}
