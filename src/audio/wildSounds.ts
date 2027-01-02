import { createRng } from '../sim/rng';
import type { EffectName } from './effects';
import type { Stereo } from './studio/studio';
import { wildMove } from './wildMoves';
import { wildVoice } from './wildVoice';

// Measured once in the voice guide. Match -23 LUFS on the louder side, with peaks capped at 0.65.
const gains: Partial<Record<EffectName, readonly number[]>> = {
  compyDefeat: [0.4649741907847998, 0.46935692986416605, 0.4813389084415287],
  raptorDefeat: [0.3937272788362725, 0.38828486889453867, 0.3847355900847085],
  triceratopsDefeat: [0.492753236345303, 0.47395999163254393, 0.4908496456787304],
  pachycephalosaurusDefeat: [0.6202151797994532, 0.6232927783493637, 0.6235400571800749],
  parasaurolophusDefeat: [0.35662805347782434, 0.4353389196316326, 0.4437106238146849],
  stegosaurusDefeat: [0.4214313885221569, 0.4123685423533128, 0.41977651183523984],
  baryonyxDefeat: [0.5839053592756704, 0.555999991810326, 0.6055477258631614],
  halszkaraptorDefeat: [0.40431019552869, 0.39767983865100587, 0.3919625643321125],
  dilophosaurusDefeat: [0.3524558811809215, 0.34346527489972245, 0.3298968538098547],
  oryctodromeusDefeat: [0.5121266686597054, 0.49394421228549235, 0.5201441938396847],
  ankylosaurusDefeat: [0.6290261205599817, 0.5483559509075682, 0.5906080012741596],
  pteranodonDefeat: [0.37444045700111783, 0.3543998988894153, 0.32804301266639285],
  troodonDefeat: [0.5067404404708368, 0.4897513847643878, 0.5260196535346184],
  coelophysisDefeat: [0.4787852135283258, 0.4635376689947983, 0.474553699019653],
  cryolophosaurusDefeat: [0.3736973067770709, 0.36065200687205584, 0.3775428247851644],
  sinosauropteryxDefeat: [0.4710793643100074, 0.489910992085075, 0.5330927346170007],
  pachyrhinosaurusDefeat: [0.5306106271329729, 0.45362087381787514, 0.46768187426469915],
  leaellynasauraDefeat: [0.43348995493647796, 0.44835503334205384, 0.4569937027727691],
  dimetrodonDefeat: [0.49976114699165863, 0.4687386523519019, 0.5265379026282334],
  kentrosaurusDefeat: [0.5345851815648496, 0.5426219884766438, 0.542200988930373],
};
const actions: Partial<Record<EffectName, readonly [string, number]>> = {
  charge: ['pachycephalosaurus', 0.3252370062494407],
  honk: ['parasaurolophus', 0.5152667501957181],
  plate: ['stegosaurus', 1.5721791613261067],
  spit: ['dilophosaurus', 0.9410585621411549],
  dig: ['oryctodromeus', 0.9390687236962679],
  club: ['ankylosaurus', 0.8330925108806271],
  drop: ['pteranodon', 1.035963976286621],
  steal: ['troodon', 1.7917009303291884],
  feed: ['coelophysis', 1.3070595263828746],
  freeze: ['cryolophosaurus', 0.8816804518920327],
  scatter: ['sinosauropteryx', 1.0311908860740235],
  burst: ['kentrosaurus', 0.8447930121504751],
  tunnelFalls: ['tunnelFalls', 0.8305145735782582],
  loot: ['loot', 1.3733131308531932],
  chipIce: ['chipIce', 1.2791728605664932],
};
function level(sound: Stereo, gain: number) {
  for (const side of [sound.left, sound.right])
    for (let i = 0; i < side.length; i++) side[i] = (side[i] ?? 0) * gain;
  return sound;
}
export function wildSounds(name: EffectName): Stereo[] | undefined {
  const takes = gains[name];
  if (takes) {
    const id = name.slice(0, -'Defeat'.length);
    return takes.map((gain, i) => level(wildVoice(id, createRng([29, 4, 6][i] ?? 29)), gain));
  }
  const action = actions[name];
  if (!action) return;
  const [id, gain] = action;
  const rng = createRng(193);
  const sound = name === 'honk' || name === 'charge' ? wildVoice(id, rng, true) : wildMove(id, rng);
  return [level(sound, gain)];
}

export const hasWildSound = (name: EffectName) => Boolean(gains[name] || actions[name]);
