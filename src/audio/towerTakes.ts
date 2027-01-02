import type { Rng } from '../sim/rng';
import { Desk, make, type Sound } from './studio/studio';
import { glide, knock, rise, softNoise, TURN } from './waves';

const { exp, sin } = Math;
type Cue = 'throwSpear' | 'throwStone' | 'hit' | 'crash';
const lengths = { throwSpear: 0.16, throwStone: 0.4, hit: 0.1, crash: 0.6 };

export function refined(name: Cue, rng: Rng, original: Sound) {
  const desk = new Desk(lengths[name]);
  const f = 0.94 + rng() * 0.12;
  desk.lay(original, { at: 0, gain: 0.62, hall: 0.08 });
  switch (name) {
    case 'throwSpear':
      desk.lay(
        make(
          0.15,
          (t) =>
            0.065 * glide(t, 2150 * f, 630, 0.065) * sin((Math.PI * t) / 0.15) ** 3 +
            0.105 * knock(t, 710 * f),
        ),
        { at: 0.004, pan: 0.18 },
      );
      break;
    case 'throwStone':
      desk.lay(
        make(
          0.34,
          (t) =>
            0.135 * knock(t, 482 * f) +
            0.16 * knock(t - 0.023, 225 * f) +
            0.125 * glide(t, 160, 91, 0.025) * rise(t, 0.005) * exp(-14 * t),
        ),
        { at: 0, pan: -0.12 },
      );
      break;
    case 'hit':
      desk.lay(
        make(
          0.1,
          (t) => 0.105 * knock(t, 1080 * f) * exp(-55 * t) + 0.104 * knock(t - 0.004, 265 * f),
        ),
        { at: 0, pan: 0.09 },
      );
      break;
    case 'crash':
      desk.lay(
        make(
          0.5,
          (t) =>
            0.18 * glide(t, 180, 69, 0.024) * rise(t, 0.003) * exp(-10 * t) +
            0.13 * knock(t, 364 * f),
        ),
        { at: 0 },
      );
      for (const at of [0.043, 0.096, 0.17, 0.23]) {
        const pitch = (460 + rng() * 640) * f;
        desk.lay(
          make(0.14, (t) => knock(t, pitch)),
          { at, gain: 0.1 * exp(-6 * at), pan: rng() - 0.5 },
        );
      }
  }
  return desk.finish(0.62, 0.19, 0.01, 'small');
}

/** Strike the material once. The short, high partials decay before the body. */
function strike(hz: number, decay: number) {
  return make(
    0.32,
    (t) =>
      rise(t, 0.0007) *
      (sin(TURN * hz * t) * exp(-decay * t) +
        0.66 * sin(TURN * hz * 2.39 * t) * exp(-decay * 1.65 * t) +
        0.45 * sin(TURN * hz * 4.77 * t) * exp(-decay * 2.5 * t) +
        0.24 * sin(TURN * hz * 7.31 * t) * exp(-decay * 4 * t)),
  );
}
export function field(name: Cue, rng: Rng) {
  const desk = new Desk(lengths[name]);
  const f = 0.91 + 0.18 * rng();
  const air = softNoise(rng);
  switch (name) {
    case 'throwSpear':
      // Shaft flexes at release. The rush of air passes the listener.
      desk.lay(strike(514 * f, 79), { at: 0, gain: 0.2, pan: -0.33 });
      for (const [at, pan, hz] of [
        [0.008, -0.36, 1710],
        [0.052, 0.4, 960],
      ] as const) {
        desk.lay(
          make(
            0.105,
            (t) =>
              (0.14 * glide(t, hz * f, hz * 0.48, 0.041) + 1.2 * air(2600 - 16500 * t)) *
              sin((Math.PI * t) / 0.105) ** 2,
          ),
          { at, pan, hall: 0.05 },
        );
      }
      break;
    case 'throwStone':
      // Ropes slipping over a pivot, then the crossbar stops the arm.
      for (let i = 0; i < 5; i++)
        desk.lay(strike((281 + i * 42) * f, 106), {
          at: 0.014 * i - 0.001 * i * i,
          gain: 0.095 + i * 0.021,
          pan: -0.25,
        });
      desk.lay(strike(134 * f, 17), { at: 0.048, gain: 0.38 });
      desk.lay(strike(341 * f, 33), { at: 0.061, gain: 0.24, pan: 0.22 });
      desk.lay(
        make(
          0.325,
          (t) =>
            rise(t, 0.035) *
            exp(-10 * t) *
            (0.21 * glide(t, 383 * f, 81, 0.067) +
              1.6 * air(930) * (1 + 0.45 * sin(TURN * 22 * t))),
        ),
        { at: 0.066, pan: 0.24 },
      );
      break;
    case 'hit':
      desk.lay(strike(812 * f, 115), { at: 0, gain: 0.31, pan: 0.14 });
      desk.lay(strike(368 * f, 64), { at: 0.008, gain: 0.33, pan: -0.1 });
      desk.lay(
        make(
          0.09,
          (t) =>
            rise(t, 0.001) *
            exp(-34 * t) *
            (0.51 * glide(t, 224 * f, 95, 0.008) + 1.3 * air(1950) * exp(-52 * t)),
        ),
        { at: 0.002 },
      );
      break;
    case 'crash':
      desk.lay(strike(203 * f, 27), { at: 0.001, gain: 0.23 });
      desk.lay(
        make(
          0.57,
          (t) =>
            rise(t, 0.004) *
            exp(-8 * t) *
            Math.tanh(1.7 * glide(t, 128 * f, 51, 0.036) + 3.6 * air(780) * exp(-6 * t)),
        ),
        { at: 0, gain: 0.47 },
      );
      for (let i = 0; i < 6; i++) {
        const hz = 305 + 950 * rng(),
          at = 0.025 + i * i * 0.01 + rng() * 0.014,
          pan = rng() - 0.5;
        for (const bounce of [0, 1])
          desk.lay(strike(hz, 55), {
            at: at + bounce * 0.074,
            gain: 0.19 * exp(-6 * at - bounce),
            pan,
          });
      }
  }
  return desk.finish(0.63, 0.24, 0.012, 'small');
}
