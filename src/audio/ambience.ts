import { createRng, type Rng } from '../sim/rng';
import { wide } from './studio/orchestra';
import { Desk, filter, type Mono, make, type Stereo, samples, shape } from './studio/studio';
import { stream } from './studio/water';
import { jungle } from './studio/wild';
import { bubble, crackOf, noise, rise, TURN } from './waves';

const SECONDS = 16;
const SEAM = 0.6;
const length = SECONDS + SEAM;
const { sin, exp } = Math;

/** Independent gusts pass each ear. Narrow resonances give the ice its whistle. */
function wind(rng: Rng, hz: number, resonance: number) {
  return wide(() => {
    const start = rng();
    const swell = (t: number) =>
      0.5 + 0.28 * sin(TURN * (t * 0.19 + start)) + 0.22 * sin(TURN * (t * 0.37 - start));
    const air = filter(
      make(length, () => noise(rng)),
      'band',
      (t) => hz * (0.62 + 0.76 * swell(t)),
      resonance,
    );
    return shape(air, (v, t) => v * (0.4 + 0.6 * swell(t)));
  });
}

type Landscape = (desk: Desk, rng: Rng) => void;

const landscapes: Readonly<Record<string, Landscape>> = {
  jungle(desk, rng) {
    desk.lay(jungle(length, rng), { at: 0, gain: 0.38, hall: 0 });
  },
  'great-river'(desk, rng) {
    desk.lay(jungle(length, rng), { at: 0, gain: 0.29, hall: 0 });
    desk.lay(stream(length, rng), { at: 0, gain: 0.155, pan: 0.1 });
  },
  'red-highlands'(desk, rng) {
    desk.lay(wind(rng, 460, 0.9), { at: 0, gain: 0.15 });
    // Pebbles loosen in groups down the face of the cliff.
    for (let at = 0.6; at < length; at += 2 + 3 * rng()) {
      const pan = noise(rng) * 0.6;
      for (let i = 0; i < 4; i++) {
        const stone = crackOf(rng, [360 + 270 * rng(), 1230 + 480 * rng()], 34, 0.25);
        desk.lay(
          make(0.25, (t) => stone(t) * rise(t, 0.002)),
          {
            at: at + i * (0.08 + 0.08 * rng()),
            pan: pan + i * 0.08,
            gain: 0.05 - i * 0.008,
            hall: 0.68,
          },
        );
      }
    }
  },
  'frozen-pass'(desk, rng) {
    desk.lay(wind(rng, 310, 1.3), { at: 0, gain: 0.21 });
    desk.lay(wind(rng, 930, 14), { at: 0, gain: 0.14, hall: 0.4 });
  },
  ashlands(desk, rng) {
    desk.lay(wind(rng, 170, 0.8), { at: 0, gain: 0.25 });
    // Bursts of cinders above the rumble.
    const cinders = wide(() => {
      let ember = 0;
      return filter(
        make(length, (t) => {
          if (rng() < 0.00024 * (1 + sin(t * 2.7))) ember = 0.15 + 0.85 * rng();
          ember *= 0.996;
          return noise(rng) * (0.03 + ember);
        }),
        'low',
        3500,
      );
    });
    desk.lay(cinders, { at: 0, gain: 0.18 });
  },
  hollow(desk, rng) {
    desk.lay(wind(rng, 275, 2.1), { at: 0, gain: 0.2, hall: 0.7 });
    for (let at = 0.5; at < length; at += 0.62 + 2.2 * rng()) {
      const hz = 410 + 560 * rng();
      const drop = make(
        0.2,
        (t) =>
          bubble(t, hz) +
          0.4 * bubble(t - 0.037, hz * 1.6) +
          0.24 * sin(TURN * 235 * t) * exp(-25 * t) * rise(t, 0.003),
      );
      desk.lay(drop, { at, pan: noise(rng) * 0.74, gain: 0.06, hall: 1.6 });
    }
  },
};

/** Overlap the last fraction of a second with the start, preserving power through the join. */
function loop(channel: Mono) {
  const end = samples(SECONDS);
  const out = channel.slice(0, end);
  for (let i = 0; i < samples(SEAM); i++) {
    const share = i / samples(SEAM);
    out[i] = (out[i] ?? 0) * Math.sqrt(share) + (channel[end + i] ?? 0) * Math.sqrt(1 - share);
  }
  return out;
}

export const ambientWorlds = Object.keys(landscapes);
export function renderAmbience(world: string): Stereo {
  const landscape = landscapes[world];
  if (!landscape) throw new Error(`No ambience for ${world}`);
  const desk = new Desk(length);
  landscape(desk, createRng(73));
  const { left, right } = desk.finish(0.12, world === 'hollow' ? 3.2 : 1.45);
  return { left: loop(left), right: loop(right) };
}
