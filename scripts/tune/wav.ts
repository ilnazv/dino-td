/** The sound as a WAV file of 16 bits. With `right` it has two channels. */
export function wavOf(sound: Float32Array, sampleRate: number, right?: Float32Array): Buffer {
  const channels = right ? [sound, right] : [sound];
  const frame = 2 * channels.length;
  const header = Buffer.alloc(44);
  const size = sound.length * frame;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + size, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // Plain samples, not compressed.
  header.writeUInt16LE(channels.length, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * frame, 28);
  header.writeUInt16LE(frame, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(size, 40);
  const samples = Buffer.alloc(size);
  channels.forEach((channel, side) => {
    channel.forEach((value, i) => {
      const at = i * frame + 2 * side;
      samples.writeInt16LE(Math.round(32767 * Math.min(1, Math.max(-1, value))), at);
    });
  });
  return Buffer.concat([header, samples]);
}
