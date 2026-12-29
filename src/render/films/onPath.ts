import { pathLength, pointAt } from '../../sim/path';
import type { MapDef } from '../../sim/types';
import { exitOf } from '../themes/jungle/jungleLayout';
import type { RoadPoint } from './filmSet';

/** Tiles before and behind a bend in which one turns. */
const BEND = 0.45;

/** A place on the road of the level, some tiles before its end and to the right of its middle, and the way it leads there. */
export function onPath(
  map: MapDef,
  before: number,
  right = 0,
  up = 0,
): { at: RoadPoint; turn: number } {
  const exit = exitOf(map);
  const walked = pathLength(map.path) - before;
  const [from, to] = [pointAt(map.path, walked - BEND), pointAt(map.path, walked + BEND)];
  const turn = Math.atan2(to.y - from.y, to.x - from.x);
  const [cos, sin] = [Math.cos(exit.heading), Math.sin(exit.heading)];
  const dx = (from.x + to.x) / 2 - Math.sin(turn) * right - exit.x;
  const dy = (from.y + to.y) / 2 + Math.cos(turn) * right - exit.y;
  return { at: [dx * cos + dy * sin, up, dy * cos - dx * sin], turn: turn - exit.heading };
}
