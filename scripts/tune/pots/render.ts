import { mkdirSync, writeFileSync } from 'node:fs';
import { type LoopName, loopNames, renderLoop } from '../../../src/audio/loops';
import { SAMPLE_RATE } from '../../../src/audio/mix';
import { refined } from '../../../src/audio/refinedPots';
import { channelsOf, type Sound, samples } from '../../../src/audio/studio/studio';
import { soundOfBattle } from '../battle';
import { clicksAtLoop, loudnessOf, peakOf } from '../measure';
import { wavOf } from '../wav';

const dir = 'tunes/refined/';
mkdirSync(dir, { recursive: true });
function save(id: string, sound: Sound) {
  const [left, right] = channelsOf(sound);
  for (const side of channelsOf(sound)) {
    if (!(peakOf(side) < 0.99) || clicksAtLoop(side)) throw Error(id);
  }
  writeFileSync(`${dir + id}.wav`, wavOf(left, SAMPLE_RATE, right));
}
const bank = new Map<LoopName, Sound>();
const gains: Record<string, number> = {};
for (const name of loopNames) {
  const a = renderLoop(name),
    b = refined(name);
  const target = loudnessOf(a);
  const sides = [b.left, b.right];
  if (sides.some((s) => s.length !== a.length)) throw Error(name);
  const energy = sides.reduce((sum, s) => sum + 10 ** (loudnessOf(s) / 10), 0) / 2;
  const gain = 10 ** (target / 20) / Math.sqrt(energy);
  gains[name] = gain;
  for (const side of sides) {
    for (let i = 0; i < side.length; i++) side[i] = (side[i] ?? 0) * gain;
    const level = loudnessOf(side);
    if (level >= -27 || level <= -37) throw Error(`${name} ${level}`);
  }
  console.log(name, target, sides.map(loudnessOf), sides.map(peakOf));
  save(`${name}-a`, a);
  save(`${name}-b`, b);
  bank.set(name, b);
}
writeFileSync(`${dir}gains.json`, JSON.stringify(gains, null, 2));
for (const id of ['a', 'b']) {
  const get = (name: LoopName) =>
    id === 'a' ? renderLoop(name) : (bank.get(name) ?? renderLoop(name));
  const dance = get('dance'),
    brew = get('brew');
  // One witch doctor shares the mix equally between brew and footwork.
  // Repeat eight whole dance cycles, easing the pot across the end.
  function combine(side: 'left' | 'right') {
    const a = 'left' in dance ? dance[side] : dance;
    const b = 'left' in brew ? brew[side] : brew;
    const out = new Float32Array(8 * a.length);
    for (let i = 0; i < out.length; i++) {
      const u = Math.min(1, i / samples(0.35));
      const liquid =
        Math.sqrt(u) * (b[i % b.length] ?? 0) +
        Math.sqrt(1 - u) * (b[(i + out.length) % b.length] ?? 0);
      out[i] = (liquid + (a[i % a.length] ?? 0)) * Math.SQRT1_2;
    }
    return out;
  }
  save(
    `witch-${id}`,
    id === 'a' ? combine('left') : { left: combine('left'), right: combine('right') },
  );
  if (process.argv.includes('--solo')) continue;
  for (const count of id === 'a' ? [30] : [12, 30]) {
    const { sound, loops, played } = soundOfBattle(
      count,
      { naturalTowers: true, wildDinos: true },
      id === 'a' ? undefined : bank,
    );
    const channels = channelsOf(sound);
    const starts =
      ([...played.values()].reduce((a, b) => a + b) * SAMPLE_RATE) / channels[0].length;
    console.log(id, count, loops, channels.map(loudnessOf), channels.map(peakOf), starts);
    if (starts >= 10 || channels.some((s) => loudnessOf(s) >= -21)) throw Error('Battle too loud');
    if (count === 30) save(`battle-${id}`, sound);
  }
}
