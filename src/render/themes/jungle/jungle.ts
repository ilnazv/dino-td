import { Color, Group, Vector3 } from 'three';
import type { MapDef } from '../../../sim/types';
import { Blocks } from '../../blocks';
import { mix, rand } from '../../noise';
import { bakeLight } from '../../stage';
import { dirtRoad } from './dirtRoad';
import { Foliage } from './foliage';
import { createJungleFloor } from './jungleFloor';
import { plantJungle } from './jungleLayout';
import { type Land, theJungle } from './land';
import { plantShape } from './plants';
import { sightsAround } from './sights';
import { createUndergrowth } from './smallThings';

/** What shows between the trees. As the sky colour of the scene it costs nothing to draw. */
export const floorColor = ({ plain: [red, green, blue] }: Land): Color =>
  bakeLight(new Color(`rgb(${red}, ${green}, ${blue})`), new Vector3(0, 1, 0));

/** Plants are a little warmer or cooler than each other, by at most this share. */
const WARMTH = 0.06;
/** How much brighter plants are in the open meadow than in the jungle. */
const SUNNY = 0.08;

/** How much light is left at the foot of a sight. */
const FOOT = 0.8;

/** The country around a map, with a road leading into it from both ends of the path. */
export function createJungle(map: MapDef, country = theJungle, whole = false): Group {
  const jungle = new Group();
  const blocks = new Blocks();
  const sights = sightsAround(map, country);
  for (const { x, z, build } of sights) {
    const shape = new Foliage();
    build(shape);
    blocks.add(shape.bake(FOOT, whole, false), { x, z, width: 1, height: 1, tint: 1 });
  }
  const standing = plantJungle(map, country, sights);
  // Plants nearest the camera come first, so that what they hide is skipped quickly.
  const plants = [...standing, ...sights.flatMap((sight) => sight.plants ?? [])].sort(
    (a, b) => b.x + b.z - a.x - a.z,
  );
  for (const { kind, x, z, height, radius, shade, choice, y } of plants) {
    const shape = plantShape(kind, choice, whole);
    const warm = 1 + (rand(x, z, 3) * 2 - 1) * WARMTH;
    const sunny = 1 + SUNNY * mix(country.from.sun, country.to.sun, country.share(x, z));
    const tint = new Color(shade * warm * sunny, shade * sunny, shade / warm);
    blocks.add(shape, { x, z, width: radius, height, tint, y });
  }
  jungle.add(...blocks.build());

  const floor = createJungleFloor(
    map,
    [...standing, ...sights.filter(({ height }) => height > 1)],
    country,
  );
  return jungle.add(floor, createUndergrowth(map, dirtRoad(map), country, sights));
}
