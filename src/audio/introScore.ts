import type { Rng } from '../sim/rng';
import { Desk, type Mono, type Place, type Stereo } from './studio/studio';

/**
 * Seconds of the jungle's intro at which something is heard. A test compares them with the film, which cannot
 * be asked here because it needs a graphics card.
 */
export const moments = {
  /** Everything stops. */
  still: 6,
  blink: 7.4,
  rears: 7.9,
  lands: 8.65,
  run: 11,
  raptor: 14,
  /** The first spear, and the time to the next. */
  throws: 15.7,
  wait: 0.12,
  hit: 17.6,
  title: 21,
  end: 24,
} as const;

/** Seconds from one step to the next: of the friend, of you, and of the raptor. */
export const steps = { friend: 0.727, you: Math.PI / 9, raptor: Math.PI / 10 } as const;

/** Seconds of a beat from the run to the title, which is six bars of four beats later. */
export const BEAT = (moments.title - moments.run) / 24;
export const beatAt = (beat: number) => moments.run + beat * BEAT;

/** A few of a kind, of which one is picked each time, as working out each one anew would take too long. */
export function someOf(count: number, sound: () => Stereo, rng: Rng): () => Stereo {
  const all = Array.from({ length: count }, sound);
  return () => all[Math.floor(rng() * count)] as Stereo;
}

/** The loudest sample of the music, and of the effects. Both volumes all the way up must leave room for both at once. */
export const LOUDEST = 0.85;

/** The ride breaks off when everything stops, with its echo. The rest starts there. */
export function cut(before: Stereo, after: Stereo): Stereo {
  const join = (one: Mono, two: Mono) => {
    const sound = new Float32Array(one.length + two.length);
    sound.set(one);
    sound.set(two, one.length);
    return sound;
  };
  return { left: join(before.left, after.left), right: join(before.right, after.right) };
}

/** A desk whose places are in seconds of the film. */
export class Scene {
  private readonly desk: Desk;

  constructor(
    private readonly from: number,
    to: number,
  ) {
    this.desk = new Desk(to - from);
  }

  lay(sound: Mono | Stereo, place: Place): void {
    this.desk.lay(sound, { ...place, at: place.at - this.from });
  }

  finish(loudest: number, echo: number, fade?: number): Stereo {
    return this.desk.finish(loudest, echo, fade);
  }
}
