import type { Rng } from '../sim/rng';
import type { Effect } from './effects';
import { Desk, drive, filter, make, type Stereo } from './studio/studio';
import { footfall } from './studio/wild';
import { rise, TURN } from './waves';

export function scene(
  seconds: number,
  add: (desk: Desk, rng: Rng) => void,
  room: 'small' | 'hall' = 'hall',
): Effect<Stereo> {
  return {
    seconds,
    play(rng) {
      const desk = new Desk(seconds);
      add(desk, rng);
      return desk.finish(room === 'hall' ? 0.49 : 0.22, room === 'hall' ? 1.55 : 0.25, 0.12, room);
    },
  };
}

/** Heel, then toes. A resonant knock carries the weight on small speakers. */
export const tread = scene(
  0.8,
  (desk, rng) => {
    desk.lay(footfall(1, rng), { at: 0, gain: 0.14, hall: 0.26 });
    desk.lay(footfall(0.34, rng), { at: 0.094, gain: 0.09, pan: 0.17 });
    const knock = make(
      0.32,
      (t) =>
        rise(t, 0.003) *
        Math.exp(-19 * t) *
        Math.sin(TURN * (137 * t + 2.8 * (1 - Math.exp(-42 * t)))),
    );
    desk.lay(filter(drive(knock, 1.9), 'high', 105), { at: 0.018, gain: 0.095, hall: 0.18 });
  },
  'small',
);
