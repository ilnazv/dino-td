import { SAMPLE_RATE } from '../audio/mix';
import { channelsOf, type Sound } from '../audio/studio/studio';

/** Samples in the form in which the browser plays them. It needs no permission to make this. */
export function createBuffer(sound: Sound): AudioBuffer {
  const channels = channelsOf(sound);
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
