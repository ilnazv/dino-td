import { MathUtils, type Object3D } from 'three';
import type { Club, Vec2 } from '../sim/types';
import { headingTo } from './towers/look';

/** How far a dino first draws its tail away, and how much too far it swings it, in radians. */
const DRAWS_BACK = 0.55;
const TOO_FAR = 0.3;
/** The share of the time until the blow in which it draws back. */
const DRAWING = 0.62;
/** Tiles from its middle to the tower at which the club hits, and how far it steps aside for that at most. */
const HITS_AT = 1.5;
const STEPS_ASIDE = 0.45;

const { PI, cos, sin, atan2, hypot } = Math;
const ease = (from: number, to: number, share: number) =>
  MathUtils.lerp(from, to, MathUtils.smoothstep(share, 0, 1));

/** Seconds in which it is in its stance from its first moment, and out of it at the end. */
const STANCE = 0.2;

/** How much a dino stands in its stance some seconds after it began to swing, from 0 to 1. */
export function stanceAt(since: number, { standsSeconds }: Club): number {
  return MathUtils.clamp(Math.min(since, standsSeconds - since) / STANCE, 0, 1);
}

/**
 * Turns a dino that stands on the road with this heading so that its tail swings at a tower, and lets it step nearer or
 * further away. Returns how far it has turned, for its feet.
 */
export function swingTail(
  model: Object3D,
  heading: number,
  tower: Vec2,
  since: number,
  { standsSeconds, hitsAfterSeconds }: Club,
): number {
  const at = { x: model.position.x, y: model.position.z };
  // Its tail points at the tower when its head points away from it.
  const away = headingTo(tower, at);
  const whole = atan2(sin(away - heading), cos(away - heading));
  const way = whole < 0 ? -1 : 1;
  const drawn = -way * DRAWS_BACK;
  const past = whole + way * TOO_FAR;
  const drawing = hitsAfterSeconds * DRAWING;
  const after = hitsAfterSeconds + 0.12;
  let turn: number;
  if (since < drawing) turn = ease(0, drawn, since / drawing);
  else if (since < hitsAfterSeconds)
    // Faster and faster until it hits.
    turn = MathUtils.lerp(drawn, whole, ((since - drawing) / (hitsAfterSeconds - drawing)) ** 1.6);
  else if (since < after) turn = MathUtils.lerp(whole, past, (since - hitsAfterSeconds) / 0.12);
  else turn = ease(past, 0, (since - after) / (standsSeconds - after));
  model.rotation.y = -(heading + turn);

  const near = hypot(at.x - tower.x, at.y - tower.y);
  const step = MathUtils.clamp(HITS_AT - near, -STEPS_ASIDE, STEPS_ASIDE);
  const share = sin(PI * MathUtils.clamp(since / standsSeconds, 0, 1)) ** 0.7;
  model.position.x += cos(away) * step * share;
  model.position.z += sin(away) * step * share;
  return turn;
}
