import { mix, smooth } from '../../noise';
import { HUTS } from '../../themes/jungle/jungleLayout';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { hop } from '../ride';
import { homeward } from '../rise';
import { part, type Shot } from '../shot';
import { AIR, DUST, WATCHER } from './farRock';
import type { Wanderers } from './wanderers';

/** When the one who looked back has turned to the gate, and when the camera has flown up. */
const TURNED = 0.9;
const FLOWN = 5;
const GATE: RoadPoint = [2.2, 0.6, -0.1];
/** When the first of the people goes in, seconds between them, and how long each takes. */
const HOME = { from: 0.2, gap: 0.25, takes: 2.6 } as const;

/** The last shot: the watcher turns to the new village, and the camera flies up to where the game is played. */
export class Settle implements Shot {
  readonly seconds = 6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Wanderers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    cast.people.forEach((person, i) => {
      const from = HOME.from + (cast.people.length - 1 - i) * HOME.gap;
      const way = part(seconds, from, from + HOME.takes);
      if (way === 1) return;
      const start: RoadPoint = [-0.1 + i * 0.5, 0, i % 2 ? 0.25 : -0.3];
      const { at, turn } = homeward(start, way, i % 2 ? HUTS[2] : HUTS[0]);
      place(person, [at[0], hop(seconds + i, 0.03), at[2]], way === 0 ? 0.1 : turn);
      person.wave(1.9, 1.9);
    });
    const { eye, to, angle } = WATCHER;
    if (seconds < TURNED) {
      const share = smooth(0, TURNED, seconds);
      cast.rock.visible = share < 0.5;
      set.veil(AIR.color, AIR.share * (1 - share));
      const [back, home] = [to, GATE].map((at) => ({
        turn: Math.atan2(at[2] - eye[2], at[0] - eye[0]),
        up: Math.atan2(at[1] - eye[1], Math.hypot(at[0] - eye[0], at[2] - eye[2])),
      })) as [{ turn: number; up: number }, { turn: number; up: number }];
      const [turn, up] = [mix(back.turn, home.turn, share), mix(back.up, home.up, share)];
      const ahead: RoadPoint = [
        eye[0] + Math.cos(turn) * Math.cos(up),
        eye[1] + Math.sin(up),
        eye[2] + Math.sin(turn) * Math.cos(up),
      ];
      set.look(eye, ahead, mix(angle - 3, ANGLE, share), 0, DUST * (1 - share));
    } else set.fly(eye, GATE, ANGLE, smooth(TURNED, FLOWN, seconds));
    set.drift(11 + seconds);
  }
}

const ANGLE = 56;
