import type { Stereo } from '../audio/film/studio';
import { SAMPLE_RATE } from '../audio/mix';

/** Samples in the form in which the browser plays them. It needs no permission to make this. */
export const createBuffer = (sound: Float32Array<ArrayBuffer>): AudioBuffer => bufferOf([sound]);

export const createStereoBuffer = ({ left, right }: Stereo): AudioBuffer => bufferOf([left, right]);

function bufferOf(channels: readonly Float32Array<ArrayBuffer>[]): AudioBuffer {
  const [{ length } = { length: 0 }] = channels;
  const buffer = new AudioBuffer({
    length,
    numberOfChannels: channels.length,
    sampleRate: SAMPLE_RATE,
  });
  channels.forEach((channel, i) => {
    buffer.copyToChannel(channel, i);
  });
  return buffer;
}
