import { mix, smooth } from '../../noise';
import type { FilmSet, RoadPoint } from '../filmSet';
import { between, type Shot } from '../shot';
import { FIRE, type Seekers, STOP } from './seekers';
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
    cast.warmUp(seconds, called);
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
