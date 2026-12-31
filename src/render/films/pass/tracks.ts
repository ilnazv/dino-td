import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { hop } from '../ride';
import { between, type Shot } from '../shot';
import { AHEAD, FIRE, type Seekers, START, STOP } from './seekers';

const [COS, SIN] = [Math.cos(AHEAD), Math.sin(AHEAD)];
/** How high the eyes are, and how much they see. */
const EYES = 0.88;
export const ANGLE = 60;
/** How thick the air is in the storm. */
export const THICK = 1.72;
/** The two others: tiles ahead and to the right. */
const mates = [
  [1.25, -0.75],
  [1.9, 0.85],
] as const;

/** The first shot: with a torch through a snowstorm, after the tracks of small feet. */
export class Tracks implements Shot {
  readonly seconds = 4.6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Seekers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const share = seconds / this.seconds;
    const [x, , z] = between(START, STOP, share);
    const eye: RoadPoint = [x, EYES + hop(seconds * 0.9, 0.035), z];
    /** A place some tiles ahead of the eyes and to their right. */
    const from = (ahead: number, right: number, up: number): RoadPoint => [
      x + COS * ahead - SIN * right,
      up,
      z + SIN * ahead + COS * right,
    ];
    cast.people.forEach((person, i) => {
      const [ahead, right] = mates[i] ?? mates[0];
      // They stop before the others can see them.
      const [px, , pz] = from(ahead - 0.7 * smooth(0.6, 1, share), right, 0);
      place(person, [px, hop(seconds * 0.9 + i * 0.4, 0.03), pz], AHEAD);
      person.wave(0.5, 0.35);
    });
    cast.hold(seconds, from(0.7, 0.42, eye[1] - 0.2 + 0.02 * Math.sin(seconds * 5)));
    cast.warmUp(seconds - this.seconds);
    cast.burn(seconds, 1);
    // Down at the tracks first, and then to where they lead.
    const up = smooth(0.35, 0.85, share);
    const [near, far] = [from(1.5, 0, 0), [FIRE[0], 0.4, FIRE[2]] as const];
    const to = between(near, far, up);
    set.look(eye, to, ANGLE, Math.sin(seconds * 2.8) * 0.012, mix(THICK, THICK - 0.1, share));
    set.gloom(1);
    cast.blow(seconds, eye);
  }
}
