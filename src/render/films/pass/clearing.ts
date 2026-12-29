import { smooth } from '../../noise';
import type { FilmSet } from '../filmSet';
import type { Shot } from '../shot';
import { COVER } from './called';
import { CLOSER, HIDING } from './fireside';
import { FAR } from './seekers';

/** When the storm is over, and when the camera has flown up. */
const OVER = 2.8;
const FLOWN = 3.9;

/** The last shot: out of the snow that covered everything, up to where the game is played. Nobody is there any more. */
export class Clearing implements Shot {
  readonly seconds = 4.6;

  constructor(private readonly set: FilmSet) {}

  show(seconds: number): void {
    const { set } = this;
    set.fly(HIDING, [FAR[0], 1.75, FAR[2]], CLOSER - 6, smooth(0, FLOWN, seconds));
    set.gloom(1 - smooth(0.5, OVER, seconds));
    set.veil(COVER, 1 - smooth(0.2, 1.6, seconds));
  }
}
