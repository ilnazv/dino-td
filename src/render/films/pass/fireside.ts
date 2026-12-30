import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { between, type Shot } from '../shot';
import { FAR, FIRE, type Seekers, STOP, seatOf } from './seekers';
import { ANGLE, THICK } from './tracks';

/** When all of them look up at once, and when their eyes light up. */
export const UP = 2.7;
export const LIT = 3.2;
/** Where the one who looks crouches, and where to. */
export const HIDING: RoadPoint = [STOP[0], 0.66, STOP[2]];
export const FIRESIDE: RoadPoint = [FIRE[0], 0.3, FIRE[2]];
export const CLOSER = 48;

/** The second shot: small dinos warm themselves at a fire, until something calls them. */
export class Fireside implements Shot {
  readonly seconds = 4.6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Seekers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const called = smooth(UP, UP + 0.18, seconds);
    cast.small.forEach((dino, i) => {
      const { at, turn } = seatOf(i);
      place(dino, at, turn);
      const shiver = Math.sin(seconds * 26 + i * 2) * 0.012 * (1 - called);
      const breath = Math.sin(seconds * 2.2 + i) * 0.02;
      const nod = Math.sin(seconds * 0.9 + i * 1.7) * 0.12;
      dino.pose({
        // Down on the ground, close to the warmth.
        y: mix(-0.3, -0.04, called) + breath,
        roll: shiver,
        neck: mix(-0.15 + nod, 0.35, called),
        head: mix(-0.1, 0.1, called),
        neckYaw: called * headTurn(at, turn),
        tail: (k) => [0.25 + 0.05 * Math.sin(seconds + i + k), 0.05],
      });
      dino.stand();
    });
    for (const eyes of cast.eyes) eyes.shine(smooth(LIT, LIT + 0.15, seconds));
    cast.burn(seconds + 4.6, 1 - 0.25 * called);
    const start: RoadPoint = [STOP[0], 0.88, STOP[2]];
    const eye = between(start, HIDING, smooth(0, 1.1, seconds));
    const angle = mix(ANGLE, CLOSER, smooth(0, 2.4, seconds));
    set.look(
      eye,
      [FIRE[0], mix(0.4, FIRESIDE[1], smooth(0, 1.1, seconds)), FIRE[2]],
      angle,
      0,
      THICK - 0.1,
    );
    set.gloom(1);
    cast.blow(seconds + 4.6, eye);
  }
}

/** How far one at this place has to turn its head to look at what calls it. */
function headTurn([x, , z]: RoadPoint, turn: number): number {
  const away = turn - Math.atan2(FAR[2] - z, FAR[0] - x);
  return 0.9 * Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(away), Math.cos(away))));
}
