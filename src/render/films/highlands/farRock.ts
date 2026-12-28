import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet, RoadPoint } from '../filmSet';
import { part, type Shot } from '../shot';
import { ROCK, type Wanderers } from './wanderers';

/** The last of the people, who looks back over the land that they came through. */
export const WATCHER = {
  eye: [-1.5, 0.86, -0.35] as RoadPoint,
  to: [ROCK.at[0], ROCK.height - 0.4, ROCK.at[2]] as RoadPoint,
  angle: 36,
} as const;
/** The air is full of dust, which also hides the blue of the sky. */
export const DUST = 0.85;
export const AIR = { color: 0xffd9a6, share: 0.22 } as const;
/** When one of the flock flies past, right in front of the eyes, and how far away. */
const PASS = { from: 1.9, to: 3.3, near: 1.9 } as const;
/** When it covers the rock. After that, nothing stands there. */
export const GONE = (PASS.from + PASS.to) / 2;

/** The second shot: something stands on a far rock. A flying dino passes, and it is gone. */
export class FarRock implements Shot {
  readonly seconds = 4.4;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Wanderers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const { eye, to } = WATCHER;
    const { shape, rock } = cast;
    rock.visible = true;
    shape.visible = seconds < GONE;
    shape.rotation.set(Math.sin(seconds * 1.1) * 0.03, 2.2, 0);
    const [dx, dy, dz] = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]];
    const away = Math.hypot(dx, dy, dz);
    const aside = mix(-3.4, 3.4, part(seconds, PASS.from, PASS.to));
    const flat = Math.hypot(dx, dz);
    const [x, y, z] = [dx, dy + 1.4, dz].map((d, i) => (eye[i] ?? 0) + (d / away) * PASS.near) as [
      number,
      number,
      number,
    ];
    const [passing] = cast.flock;
    if (passing && Math.abs(aside) < 3.4) {
      const turn = Math.atan2(dx, -dz);
      place(passing, [x - (dz / flat) * aside, y - 1.36, z + (dx / flat) * aside], turn);
      passing.walk(seconds * 1.3);
    }
    const breath = Math.sin(seconds * 1.6) * 0.012;
    const angle = mix(WATCHER.angle + 3, WATCHER.angle - 3, smooth(0, this.seconds, seconds));
    set.look([eye[0], eye[1] + breath, eye[2]], to, angle, 0, DUST);
    set.veil(AIR.color, AIR.share);
    set.drift(seconds * 2.5);
  }
}
