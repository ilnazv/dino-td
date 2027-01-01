import { createRng, type Rng } from '../sim/rng';
import { wide } from './studio/orchestra';
import { Desk, drive, filter, type Mono, make, type Stereo, samples, shape } from './studio/studio';
import { stream } from './studio/water';
import { growl, jungle } from './studio/wild';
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

function forest(gain: number) {
  return (desk: Desk, rng: Rng) => {
    const calls = new Desk(length);
    desk.lay(jungle(length, rng, calls), { at: 0, gain, hall: 0 });
    const birds = calls.finish(0.8, 1.6);
    return {
      left: loop(birds.left).map((v) => v * gain),
      right: loop(birds.right).map((v) => v * gain),
    };
  };
}

type Landscape = (desk: Desk, rng: Rng) => Stereo | undefined;

const landscapes: Readonly<Record<string, Landscape>> = {
  jungle: forest(0.38),
  'great-river': forest(0.29),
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

function finish(desk: Desk, decay: number) {
  const { left, right } = desk.finish(0.12, decay);
  return { left: loop(left), right: loop(right) };
}

export function renderWorld(world: string) {
  const landscape = landscapes[world];
  if (!landscape) throw new Error(`No ambience for ${world}`);
  const desk = new Desk(length);
  const rng = createRng(73);
  const birds = landscape(desk, rng);
  const base = finish(desk, world === 'hollow' ? 3.2 : 1.45);
  return { base, birds, water: world === 'great-river' ? renderWater(rng) : undefined };
}

export function renderWater(rng = createRng(147)) {
  const desk = new Desk(length);
  desk.lay(stream(length, rng), { at: 0, gain: 0.155, pan: 0.1 });
  return finish(desk, 1.45);
}

/** Short paired croaks from different parts of a pond. */
export function renderFrogs() {
  const rng = createRng(319);
  const desk = new Desk(length);
  for (let at = 0.56; at < SECONDS; at += 1.7 + 1.6 * rng()) {
    const pan = 1.5 * rng() - 0.75;
    const size = rng();
    for (let n = 0; n < (size > 0.6 ? 1 : 2); n++) {
      const span = 0.24 + 0.12 * size;
      const hz = 126 - 48 * size + 14 * n;
      const voice = growl(
        span,
        {
          pitch: `0:${hz} 0.08:${hz * 1.35} 0.29:${hz * 0.86}`,
          throat: '0:410 0.07:625 0.26:360',
          mouth: '0:1100 0.1:1420 0.27:880',
          rough: 0.14,
          under: 0.15,
          breath: 0.055,
          flutter: 37,
        },
        rng,
      );
      const croak = shape(
        drive(voice, 8),
        (v, t) =>
          v * rise(t, 0.036) * rise(span - t, 0.092) * (0.66 + 0.34 * Math.sin(TURN * 18 * t)),
      );
      desk.lay(croak, { at: at + 0.39 * n, pan, gain: 0.075 - 0.017 * n, hall: 0.32 });
    }
  }
  return finish(desk, 1.45);
}

/** What plays on the world map, with birds and the Great River at their usual volume. */
export function renderAmbience(world: string): Stereo {
  const { base, birds, water } = renderWorld(world);

  for (const key of ['left', 'right'] as const) {
    const channel = base[key];
    for (let i = 0; i < channel.length; i++)
      channel[i] = (channel[i] ?? 0) + (birds?.[key][i] ?? 0) + (water?.[key][i] ?? 0);
  }
  return base;
}
