import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  Vector3,
} from 'three';
import type { MapDef } from '../../../sim/types';
import { bake, type Facets, type Part } from '../../bake';
import { Blocks } from '../../blocks';
import { rand } from '../../noise';
import { bakeLight } from '../../stage';
import { dirtRoad } from './dirtRoad';
import { createJungleFloor, FLOOR } from './jungleFloor';
import { type LowKind, plantJungle, type TreeKind } from './jungleLayout';
import { createUndergrowth } from './smallThings';
import { treeShape } from './trees';

/** What shows between the trees. As the sky colour of the scene it costs nothing to draw. */
export const floorColor = bakeLight(FLOOR, new Vector3(0, 1, 0));

/** Low plants 1 high whose leaves reach 1 from the middle. */
const lowPlants: Record<LowKind, readonly Part[]> = {
  bush: [
    [leafBall(0.8, 0, 0.45, 0, 0.55), 0x4a8f3c],
    [leafBall(0.5, 0.5, 0.3, 0.3, 0.35), 0x5ba447],
  ],
  fern: leaves(7, 0.15, -0.7, 0x74b84c),
  rock: [[new IcosahedronGeometry(1, 0).scale(1, 0.8, 0.8).rotateY(0.6), 0x8b8a7e]],
};

/** Plants are a little warmer or cooler than each other, by at most this share. */
const WARMTH = 0.06;

/** The jungle around a map, with a road leading into it from both ends of the path. */
export function createJungle(map: MapDef): Group {
  const jungle = new Group();
  const baked = new Map<string, Facets>(
    Object.entries(lowPlants).map(([kind, parts]) => [kind, bake(parts)]),
  );
  const blocks = new Blocks();
  // Plants nearest the camera come first, so that what they hide is skipped quickly.
  const plants = plantJungle(map).sort((a, b) => b.x + b.z - a.x - a.z);
  for (const { kind, x, z, height, radius, shade, choice } of plants) {
    const shape = baked.get(kind) ?? treeShape(kind as TreeKind, choice);
    const warm = 1 + (rand(x, z, 3) * 2 - 1) * WARMTH;
    const tint = new Color(shade * warm, shade, shade / warm);
    blocks.add(shape, { x, z, width: radius, height, tint });
  }
  jungle.add(...blocks.build());

  const floor = createJungleFloor(map, plants);
  return jungle.add(floor, createUndergrowth(map, dirtRoad(map)));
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
