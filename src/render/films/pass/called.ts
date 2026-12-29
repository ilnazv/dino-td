import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { between, part, type Shot } from '../shot';
import { CLOSER, FIRESIDE, HIDING } from './fireside';
import { FAR, FIRE, type Seekers, seatOf } from './seekers';
import { THICK } from './tracks';

/** Tiles per second that they run, and when the first and the last of them start. */
const RUN = { pace: 2.6, last: 0.35 } as const;
/** When something can be seen, and when the snow covers everything. */
export const SEEN = 0.9;
const WHITE = 3.1;
/** The colour of the snow that covers the picture. */
export const COVER = 0xe6eef8;

/** The third shot: they run off into the dark, where something tall stands with its arms raised. */
export class Called implements Shot {
  readonly seconds = 3.7;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Seekers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    cast.small.forEach((dino, i) => {
      const { at } = seatOf(i);
      const goal: RoadPoint = [FAR[0] + (at[0] - FIRE[0]), 0, FAR[2] + (at[2] - FIRE[2])];
      const way = Math.hypot(goal[0] - at[0], goal[2] - at[2]);
      const ran = Math.max(0, seconds - (RUN.last * i) / cast.small.length) * RUN.pace;
      if (ran >= way) return;
      // Those in front of the fire run around it.
      const [x, , z] = between(at, goal, ran / way);
      const turn = Math.atan2(goal[2] - at[2], goal[0] - at[0]);
      place(dino, [x, 0, z], turn);
      dino.walk(ran + i * 0.3);
      cast.eyes[i]?.shine(1);
    });
    cast.burn(seconds + 9.2, mix(0.75, 0.2, smooth(0, 1.6, seconds)));
    cast.loom(smooth(SEEN, SEEN + 0.9, seconds));
    const up = smooth(0.3, 1.6, seconds);
    const to = between(FIRESIDE, [FAR[0], 1.75, FAR[2]], up);
    set.look(HIDING, to, mix(CLOSER, CLOSER - 6, part(seconds, 0, this.seconds)), 0, THICK - 0.1);
    set.gloom(1);
    set.veil(COVER, smooth(WHITE, this.seconds, seconds));
    cast.blow(seconds + 9.2, HIDING);
  }
}
