import { createRng } from '../sim/rng';
import { type LoopName, loops } from './loops';
import { SAMPLE_RATE } from './mix';
import { Desk, filter, type Mono, make, type Stereo, samples, shape } from './studio/studio';
import { noise, rise, TURN } from './waves';

const { sin, exp, min, sqrt } = Math;

// Warm the filters and room with the end of the previous turn. A splash or a
// scrape can cross the join without having to fall silent or change direction.
export function pot(name: LoopName): Stereo {
  const rng = createRng({ tar: 314, lava: 457, volcano: 716, brew: 287, dance: 914 }[name]);
  const seconds = samples(loops[name].seconds) / SAMPLE_RATE;
  const lead = 1.6;
  const desk = new Desk(lead + seconds + 0.04);
  const side = () => noise(rng) * 0.65;
  const between = (a: number, b: number) => a + (b - a) * rng();
  function lay(sound: Mono, at: number, gain: number, pan: number, hall = 0.085) {
    const when = ((at % seconds) + seconds) % seconds;
    desk.lay(sound, { at: lead + when, gain, pan, hall });
    if (lead + when + sound.length / SAMPLE_RATE > seconds)
      desk.lay(sound, { at: lead + when - seconds, gain, pan, hall });
  }
  function scatter(rate: number, event: (t: number, pan: number) => void) {
    for (let t = rng() / rate; t < seconds; t += between(0.3, 1.7) / rate) event(t, side());
  }
  // A filtered rush of gas or liquid. The pressure and the width of the
  // opening change together, so even the quiet layers keep moving.
  function rush(
    at: number,
    pan: number,
    span: number,
    hz: number,
    gain: number,
    q = 0.8,
    attack = 0.13,
  ) {
    const raw = make(span, () => noise(rng));
    const flow = filter(raw, 'band', (t) => hz * (1.17 - (0.62 * t) / span), q);
    lay(
      shape(
        flow,
        (v, t) => v * rise(t, attack * span) * rise(span - t, 0.22 * span) * exp((-2.6 * t) / span),
      ),
      at,
      gain,
      pan,
    );
  }
  // The cavity shrinks as it vents. Large bubbles flex longer than tiny ones.
  function vent(at: number, pan: number, hz: number, gain: number, viscous = false) {
    const decay = min(0.062, (viscous ? 3.5 : 6.4) / hz);
    const span = decay * 5;
    const slide = between(0.12, 0.42);
    const voice = make(span, (t) => {
      const x = t / decay;
      const phase = TURN * hz * (t + slide * (t + decay * (exp(-x) - 1)));
      return (
        (sin(phase) + 0.19 * sin(2.07 * phase) * exp(-x)) *
        rise(t, 0.0016) *
        exp(-x) *
        rise(span - t, 0.004)
      );
    });
    lay(voice, at, gain, pan);
    rush(at + 0.002, pan, span * 0.48, 2.2 * hz, 1.7 * gain, 1.4, 0.04);
  }
  // Several damped resonances in a chip of rock, wood or bone.
  function tap(at: number, pan: number, hz: number, gain: number, span: number) {
    const pulse = make(span, (t) => noise(rng) * rise(t, 0.00034) * exp((-23 * t) / span));
    for (const ratio of [1, between(1.7, 2.2), between(2.5, 3.8)]) {
      const ring = filter(pulse, 'band', hz * ratio, between(3, 8));
      lay(
        shape(ring, (v, t) => v * rise(span - t, 0.006)),
        at,
        gain * sqrt(1500 / (hz * ratio)),
        pan,
        0.14,
      );
    }
  }

  switch (name) {
    case 'tar':
      // Tar stretches over the lip, breaks loose, then slaps back down in folds.
      scatter(5, (t, p) => rush(t, p, between(0.35, 0.8), between(210, 550), 0.33, 1.22, 0.28));
      scatter(3.35, (t, p) => {
        const radius = rng();
        const hz = 92 + 119 * (1 - radius);
        rush(t, p, 0.15, 390, 0.29, 1.4, 0.52);
        vent(t + 0.07, p, hz, 0.076 + 0.086 * radius, true);
        rush(t + 0.094, p, 0.094, 750, 0.29);
        for (let i = 0; i < 4; i++)
          vent(
            t + between(0.1, 0.18),
            p * 0.67 + side() * 0.33,
            hz * between(1.45, 3.4),
            between(0.014, 0.054),
            true,
          );
      });
      scatter(12, (t, p) => rush(t, p, 0.044, between(720, 1870), 0.13, 1.2, 0.045));
      break;
    case 'lava':
      // Dense convection, air trapped under a skin of cooling rock and brittle fractures.
      scatter(7, (t, p) => rush(t, p, 0.94, between(105, 235), 0.58, 0.93, 0.21));
      scatter(3.9, (t, p) => {
        const weight = rng();
        rush(t, p, 0.39, between(310, 570), 0.38, 0.95, 0.32);
        vent(t + 0.091, p, between(71, 128), 0.065 + 0.053 * weight, true);
        rush(t + 0.12, p, 0.24, between(1150, 2010), 0.14 * weight, 0.74, 0.085);
        for (let i = 0; i < 7; i++) {
          const at = t + 0.083 + rng() ** 2 * 0.18;
          rush(at, p, between(0.009, 0.034), between(1300, 3850), between(0.09, 0.35), 1.25, 0.04);
        }
      });
      scatter(5, (t, p) => tap(t, p, between(455, 1280), between(0.26, 0.65), 0.058));
      break;
    case 'volcano':
      scatter(6, (t, p) => rush(t, p * 0.6, 1.06, between(61, 131), 1.13, 1.3, 0.28));
      scatter(1.14, (t, p) => {
        const strength = between(0.62, 1.15);
        rush(t, p, 0.73, 152, 1.65 * strength, 1.12, 0.065);
        rush(t + 0.03, p, 0.56, 397, 0.71 * strength, 0.72, 0.15);
        rush(t + 0.065, p, 0.49, 1090, 0.21 * strength, 0.87, 0.19);
        for (let i = 0; i < 12; i++) {
          const landing = t + between(0.16, 0.68),
            where = side();
          tap(landing, where, between(187, 750), between(0.19, 0.62), 0.095);
          rush(landing, where, 0.074, 770, 0.27, 1, 0.04);
        }
      });
      break;
    case 'brew':
      // A thin rolling boil. Clusters of small bubbles run up the sides.
      scatter(9, (t, p) => rush(t, p, 0.42, between(465, 1270), 0.115, 1.13, 0.37));
      scatter(9, (t, p) => {
        const hz = between(301, 813);
        vent(t, p, hz, between(0.021, 0.068));
        for (let i = 0; i < 8; i++) {
          const moment = t + rng() * 0.16;
          vent(moment, p * 0.71 + 0.29 * side(), between(660, 2230), between(0.007, 0.032));
        }
      });
      scatter(16, (t, p) => rush(t, p, 0.06, between(1750, 3550), 0.066, 1.33, 0.15));
      break;
    case 'dance':
      // Eight weight shifts at the pace of the model. Bare feet on a stool,
      // the butt of a staff and the loose bones swinging past the mask.
      for (let i = 0; i < 8; i++) {
        const at = 0.14 + (i * seconds) / 8,
          pan = i % 2 ? 0.24 : -0.24;
        const weight = between(0.76, 1.09);
        rush(at - 0.09, pan, 0.154, 680, 0.19, 1, 0.52);
        rush(at, pan, 0.147, 136, 2.1 * weight, 1.08, 0.04);
        tap(at + 0.004, pan, between(190, 246), 1.6 * weight, 0.136);
        if (i % 2 === 0) {
          tap(at + 0.02, -0.35, 365, 0.97, 0.119);
          rush(at + 0.021, -0.35, 0.076, 1470, 0.29, 1, 0.035);
        }
        for (let j = 0; j < 13; j++) {
          const delay = between(0, 0.134);
          tap(
            at - 0.024 + delay,
            pan + side() * 0.52,
            between(820, 2250),
            between(0.18, 0.63) * exp(-8 * delay),
            between(0.022, 0.055),
          );
        }
      }
  }
  const { left, right } = desk.finish(0.83, 0.19, 0.018, 'small');
  const cut = (s: Mono) => s.slice(samples(lead), samples(lead + seconds));
  return { left: cut(left), right: cut(right) };
}
