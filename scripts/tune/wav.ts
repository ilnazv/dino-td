/** The sound as a WAV file with one channel of 16 bits. */
export function wavOf(sound: Float32Array, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  const size = sound.length * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + size, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // Plain samples, not compressed.
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(size, 40);
  const samples = Buffer.alloc(size);
  sound.forEach((value, i) => {
    samples.writeInt16LE(Math.round(32767 * Math.min(1, Math.max(-1, value))), i * 2);
  });
  return Buffer.concat([header, samples]);
}
