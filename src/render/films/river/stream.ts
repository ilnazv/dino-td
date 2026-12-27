import { CatmullRomCurve3, Vector3 } from 'three';
import type { RoadPoint } from '../filmSet';

/** The middle of the river of the first level, up the stream to where it goes on behind the village. */
const line = new CatmullRomCurve3(
  [
    [-12, -22],
    [-11, -12],
    [-9, -6.6],
    [-6, -4],
    [-2, -3.2],
    [2, -4.4],
    [10, -9],
  ].map(([along = 0, aside = 0]) => new Vector3(along, 0, aside)),
);
const LENGTH = line.getLength();

/** A place on the river, some tiles up the stream from its start and to the right of its middle, and the way it flows from. */
export function onRiver(tiles: number, right = 0, up = 0): { at: RoadPoint; turn: number } {
  const share = Math.min(1, Math.max(0, tiles / LENGTH));
  const { x, z } = line.getPointAt(share);
  const ahead = line.getTangentAt(share);
  return {
    at: [x - ahead.z * right, up, z + ahead.x * right],
    turn: Math.atan2(ahead.z, ahead.x),
  };
}
