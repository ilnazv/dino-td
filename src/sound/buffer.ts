import { SAMPLE_RATE } from '../audio/mix';

/** Samples in the form in which the browser plays them. It needs no permission to make this. */
export function createBuffer(sound: Float32Array<ArrayBuffer>): AudioBuffer {
  const buffer = new AudioBuffer({ length: sound.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(sound, 0);
  return buffer;
}
