import { smooth } from '../../noise';
import { HUTS } from '../../themes/jungle/jungleLayout';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { hop } from '../ride';
import { homeward } from '../rise';
import { between, part, type Shot } from '../shot';
import { CHILD, placeDrinkers } from './drink';
import type { Travellers } from './travellers';

/** When the child has turned to the gate, and when the camera has flown up. */
const TURNED = 0.75;
const FLOWN = 4.9;
const GATE: RoadPoint = [2.2, 0.55, -0.1];
/** When the first of the people goes in, seconds between them, and how long each takes. */
const HOME = { from: 0.2, gap: 0.25, takes: 2.6 } as const;

/** The last shot: the child turns to the new village, and the camera flies up to where the game is played. */
export class Arrive implements Shot {
  readonly seconds = 6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Travellers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    cast.people.forEach((person, i) => {
      const from = HOME.from + (cast.people.length - 1 - i) * HOME.gap;
      const way = part(seconds, from, from + HOME.takes);
      if (way === 1) return;
      const start: RoadPoint = [-0.35 + i * 0.5, 0, i % 2 ? 0.2 : -0.35];
      const { at, turn } = homeward(start, way, i % 2 ? HUTS[2] : HUTS[0]);
      place(person, [at[0], hop(seconds + i, 0.03), at[2]], way === 0 ? 0.1 : turn);
      person.wave(1.9, 1.9);
    });
    if (seconds < TURNED) {
      // The dinos are behind the child as soon as it has turned.
      if (seconds < TURNED / 2) placeDrinkers(cast, 4.8 + seconds);
      const share = smooth(0, TURNED, seconds);
      const to = between(CHILD.to, GATE, share);
      // It turns past the pole, and not through what is close to it.
      const away = 1.6 * Math.sin(Math.PI * share);
      set.look(CHILD.eye, [to[0] + away * 0.6, to[1], to[2] - away], CHILD.angle);
    } else {
      set.fly(CHILD.eye, GATE, CHILD.angle, smooth(TURNED, FLOWN, seconds));
    }
    set.drift(4.8 + seconds);
  }
}
