import type { Rng } from '../sim/rng';
import type { Wave } from './instruments';
import { SAMPLE_RATE } from './mix';
import { curve, noise, resonance, softNoise, TURN } from './waves';

const { exp, sin, tanh } = Math;

/** The throat of a big animal. Curves are written as `seconds:value`, as for the other dinos. */
export interface Throat {
  /** In hertz. */
  readonly pitch: string;
  readonly loud: string;
  /** The pitches that ring in its throat and its mouth. An opening mouth raises both. */
  readonly throat: string;
  readonly mouth: string;
  /** From 0 to 1: how uneven the voice is. */
  readonly rough: number;
  /** From 0 to 1: how weak every other beat of the voice is, which adds a growl an octave lower. */
  readonly under: number;
  /** How far it is overdriven, where 1 is clean. */
  readonly drive: number;
  readonly breath: number;
  /** How many times a second its throat flutters, and how much. */
  readonly flutter?: readonly [hertz: number, depth: number];
}

export function voiceOf(rng: Rng, sound: Throat): Wave {
  const { rough, under, drive, breath, flutter = [1, 0] } = sound;
  const [pitchAt, loudAt] = [curve(sound.pitch), curve(sound.loud)];
  const [throatAt, mouthAt] = [curve(sound.throat), curve(sound.mouth)];
  const [inThroat, inMouth, inNose] = [resonance(110), resonance(190), resonance(420)];
  const air = softNoise(rng);
  let [beat, turned, odd] = [0, 0, false];
  let [speed, strength] = [1, 1];
  return (t) => {
    const loud = loudAt(t);
    const step = (pitchAt(t) * speed) / SAMPLE_RATE;
    beat += step;
    turned += step;
    if (beat >= 1) {
      beat -= 1;
      odd = !odd;
      speed = 1 + 0.22 * rough * noise(rng);
      strength = (odd ? 1 - under : 1) * (1 - 0.6 * rough * rng());
    }
    const [rate, depth] = flutter;
    const flap = 1 - depth * (0.5 + 0.5 * sin(TURN * rate * t + 1.5 * sin(11 * t)));
    const pulse = strength * (exp(-7 * beat) - 0.14);
    const source = pulse * flap + breath * air(3200) * (0.35 + exp(-4 * beat));
    const ringing =
      inThroat(source, throatAt(t)) +
      0.6 * inMouth(source, mouthAt(t)) +
      0.35 * inNose(source, 2300) +
      0.2 * strength * flap * sin(TURN * turned);
    return tanh(drive * 0.5 * ringing) * loud;
  };
}
