import type { Rng } from '../sim/rng';
import { Desk, make, type Stereo } from './studio/studio';
import { glide, knock, rise, TURN } from './waves';

const duration = { throwSpear: 0.16, throwStone: 0.4, hit: 0.1, crash: 0.6 };
const { sin, exp, PI } = Math;

/** A springy wooden toy theatre. Bends and short resonances supply all the texture. */
export function arcade(name: keyof typeof duration, rng: Rng): Stereo {
  const desk = new Desk(duration[name]);
  const pitch = 0.93 + 0.14 * rng();
  const side = rng() < 0.5 ? -1 : 1;
  function strike(at: number, hz: number, gain: number, pan: number) {
    const f = hz * pitch;
    const body = make(
      0.13,
      (t) =>
        rise(0.13 - t, 0.01) *
        (knock(t, f) + 0.29 * knock(t - 0.0015, f * 1.71) + 0.16 * knock(t, f * 4.38)),
    );
    desk.lay(body, { at, gain, pan: side * pan, hall: 0.07 });
  }

  if (name === 'throwSpear') {
    // An initial flick, then three whistles converge as the shaft sweeps by.
    strike(0, 580, 0.12, -0.3);
    for (const i of [-1, 0, 1]) {
      const fly = make(0.13, (t) => {
        const arc = sin((PI * t) / 0.13) ** 2;
        const phase = TURN * pitch * ((470 + 110 * i) * t + (2600 - 370 * i) * t * t);
        const flutter = 1.1 * sin(TURN * (92 + 30 * i) * t);
        return arc * (sin(phase + flutter) + 0.21 * sin(2.2 * phase));
      });
      desk.lay(fly, {
        at: 0.016 + i * 0.012,
        pan: i * side * 0.44,
        gain: i === 0 ? 0.12 : 0.064,
        hall: 0.03,
      });
    }
  } else if (name === 'throwStone') {
    // The arm springs up. Two pegs knock together when the sling goes slack.
    strike(0, 212, 0.27, -0.3);
    const swing = make(0.31, (t) => {
      const bend = 155 * t - 1.42 * (1 - exp(-65 * t)) + 450 * t * t;
      const wobble = 0.95 * sin(TURN * 23 * t) * exp(-17 * t);
      const phase = TURN * pitch * bend + wobble;
      return (
        rise(t, 0.009) *
        rise(0.31 - t, 0.03) *
        exp(-10 * t) *
        (sin(phase) + 0.31 * sin(2.15 * phase))
      );
    });
    desk.lay(swing, { at: 0.012, gain: 0.28, hall: 0.04 });
    const stop = 0.083 + 0.015 * rng();
    strike(stop, 360, 0.18, 0.22);
    strike(stop + 0.022, 250, 0.12, 0.37);
  } else if (name === 'hit') {
    // A high tick over a quick, hollow pop.
    strike(0, 965, 0.14, -0.21);
    const pop = make(0.092, (t) => {
      const tone = glide(t, 735 * pitch, 185 * pitch, 0.011);
      return rise(t, 0.001) * rise(0.092 - t, 0.01) * exp(-40 * t) * tone;
    });
    desk.lay(pop, { at: 0.002, gain: 0.29, pan: 0.12 * side, hall: 0.035 });
    strike(0.014 + 0.005 * rng(), 484, 0.08, 0.33);
  } else {
    // A falling low drum, a smaller bounce, then fragments scatter to either side.
    const slam = make(0.47, (t) => {
      const floor = glide(t, 230 * pitch, 56 * pitch, 0.019);
      const shell = glide(t, 402 * pitch, 119 * pitch, 0.024);
      return (
        rise(t, 0.002) * rise(0.47 - t, 0.035) * exp(-10 * t) * (floor + 0.48 * shell * exp(-6 * t))
      );
    });
    desk.lay(slam, { at: 0, gain: 0.31, hall: 0.1 });
    strike(0.003, 304, 0.18, 0.14);
    strike(0.017, 136, 0.15, -0.23);
    desk.lay(slam, { at: 0.105 + 0.015 * rng(), gain: 0.081, hall: 0.06 });
    for (let i = 0; i < 7; i++) {
      const at = 0.028 + 0.038 * i + 0.023 * rng();
      strike(at, 445 + 755 * rng(), 0.105 * exp(-0.31 * i), (i % 2 ? 1 : -1) * (0.27 + 0.06 * i));
    }
  }
  return desk.finish(0.76, 0.15, 0.017, 'small');
}
