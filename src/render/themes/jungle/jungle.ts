import { Color, Group, Vector3 } from 'three';
import type { MapDef } from '../../../sim/types';
import { Blocks } from '../../blocks';
import { rand } from '../../noise';
import { bakeLight } from '../../stage';
import { dirtRoad } from './dirtRoad';
import { createJungleFloor, FLOOR } from './jungleFloor';
import { plantJungle } from './jungleLayout';
import { plantShape } from './plants';
import { createUndergrowth } from './smallThings';

/** What shows between the trees. As the sky colour of the scene it costs nothing to draw. */
export const floorColor = bakeLight(FLOOR, new Vector3(0, 1, 0));

/** Plants are a little warmer or cooler than each other, by at most this share. */
const WARMTH = 0.06;

/** The jungle around a map, with a road leading into it from both ends of the path. */
export function createJungle(map: MapDef): Group {
  const jungle = new Group();
  const blocks = new Blocks();
  // Plants nearest the camera come first, so that what they hide is skipped quickly.
  const plants = plantJungle(map).sort((a, b) => b.x + b.z - a.x - a.z);
  for (const { kind, x, z, height, radius, shade, choice } of plants) {
    const shape = plantShape(kind, choice);
    const warm = 1 + (rand(x, z, 3) * 2 - 1) * WARMTH;
    const tint = new Color(shade * warm, shade, shade / warm);
    blocks.add(shape, { x, z, width: radius, height, tint });
  }
  jungle.add(...blocks.build());

  const floor = createJungleFloor(map, plants);
  return jungle.add(floor, createUndergrowth(map, dirtRoad(map)));
}
