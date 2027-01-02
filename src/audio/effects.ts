import { createRng, type Rng } from '../sim/rng';
import * as studio from './bossStudio';
import * as broodMother from './broodMotherCalls';
import {
  ankylosaurusCalls,
  baryonyxCalls,
  coelophysisCalls,
  compyCalls,
  cryolophosaurusCalls,
  dilophosaurusCalls,
  dimetrodonCalls,
  halszkaraptorCalls,
  kentrosaurusCalls,
  leaellynasauraCalls,
  oryctodromeusCalls,
  pachycephalosaurusCalls,
  pachyrhinosaurusCalls,
  parasaurolophusCalls,
  pteranodonCalls,
  raptorCalls,
  sinosauropteryxCalls,
  stegosaurusCalls,
  triceratopsCalls,
  troodonCalls,
} from './dinoCalls';
import {
  burst,
  charge,
  chipIce,
  club,
  dig,
  drop,
  feed,
  freeze,
  honk,
  loot,
  plate,
  scatter,
  spit,
  steal,
  tunnelFalls,
} from './dinoMoves';
import type { Wave } from './instruments';
import { SAMPLE_RATE } from './mix';
import { towerSounds } from './natural';
import * as nightwing from './nightwingCalls';
import * as sailjaw from './sailjawCalls';
import type { Sound, Stereo } from './studio/studio';
import * as thunderfoot from './thunderfootCalls';
import * as tyrant from './tyrantCalls';
import { bubble, glide, knock, noise, ping, rise, softNoise, TURN, thud } from './waves';
import { wildSounds } from './wildSounds';
import * as winterclaw from './winterclawCalls';

export interface Effect<T = Wave> {
  readonly seconds: number;
  readonly play: (rng: Rng) => T;
}

type AnyEffect = Effect<Wave | Stereo>;

const { sin, exp } = Math;

/** Every short sound of the game. Some have several versions, of which one is played at random. */
export const effects = {
  /** A spear leaves the hand. */
  throwSpear: {
    seconds: 0.16,
    play: (rng) => {
      const air = softNoise(rng);
      return (t) => 0.9 * air(900 + 9000 * t) * sin(Math.PI * rise(t, 0.16)) ** 2;
    },
  },
  /** The arm of a catapult hits its frame, and the stone flies off. */
  throwStone: {
    seconds: 0.4,
    play: (rng) => {
      const air = softNoise(rng);
      return (t) => 0.3 * knock(t, 170) + 0.9 * air(700 - 900 * t) * rise(t, 0.08) * exp(-9 * t);
    },
  },
  /** A spear or a sting arrives. */
  hit: {
    seconds: 0.1,
    play: (rng) => (t) =>
      0.2 * glide(t, 420, 160, 0.02) * rise(t, 0.001) * exp(-45 * t) +
      0.06 * noise(rng) * exp(-160 * t),
  },
  /** A stone lands, and earth rains down. */
  crash: {
    seconds: 0.6,
    play: (rng) => {
      const earth = softNoise(rng);
      return (t) =>
        0.32 * thud(t) + 1.1 * earth(1500 * exp(-6 * t) + 200) * rise(t, 0.002) * exp(-7 * t);
    },
  },
  /** The tar idol lands, and tar slaps on the ground all around it. */
  stamp: {
    seconds: 0.6,
    play: (rng) => {
      const slap = softNoise(rng);
      const squelch = (t: number) => bubble(t, 210) + bubble(t - 0.07, 290) + bubble(t - 0.13, 170);
      return (t) =>
        0.24 * thud(t) +
        0.1 * knock(t, 140) +
        0.7 * slap(900 * exp(-9 * t) + 150) * rise(t, 0.004) * exp(-12 * t) +
        0.13 * squelch(t - 0.08);
    },
  },
  /** A geyser blows: a deep push, water that rushes up, and drops that patter down. */
  geyser: {
    seconds: 1.5,
    play: (rng) => {
      const [rush, hiss, patter] = [softNoise(rng), softNoise(rng), softNoise(rng)];
      return (t) =>
        0.16 * thud(t) +
        0.75 * rush(500 + 1700 * exp(-3 * t)) * rise(t, 0.09) * exp(-2.8 * t) +
        0.22 * hiss(6000) * rise(t, 0.2) * exp(-3.2 * t) +
        0.5 * patter(2600) * rise(t - 0.55, 0.15) * exp(-5 * Math.max(0, t - 0.55));
    },
  },
  compyDefeat: compyCalls,
  raptorDefeat: raptorCalls,
  triceratopsDefeat: triceratopsCalls,
  pachycephalosaurusDefeat: pachycephalosaurusCalls,
  parasaurolophusDefeat: parasaurolophusCalls,
  stegosaurusDefeat: stegosaurusCalls,
  baryonyxDefeat: baryonyxCalls,
  halszkaraptorDefeat: halszkaraptorCalls,
  dilophosaurusDefeat: dilophosaurusCalls,
  oryctodromeusDefeat: oryctodromeusCalls,
  ankylosaurusDefeat: ankylosaurusCalls,
  pteranodonDefeat: pteranodonCalls,
  troodonDefeat: troodonCalls,
  coelophysisDefeat: coelophysisCalls,
  cryolophosaurusDefeat: cryolophosaurusCalls,
  sinosauropteryxDefeat: sinosauropteryxCalls,
  pachyrhinosaurusDefeat: pachyrhinosaurusCalls,
  leaellynasauraDefeat: leaellynasauraCalls,
  dimetrodonDefeat: dimetrodonCalls,
  kentrosaurusDefeat: kentrosaurusCalls,
  broodMotherDefeat: broodMother.defeats,
  sailjawDefeat: sailjaw.defeats,
  thunderfootDefeat: thunderfoot.defeats,
  tyrantDefeat: tyrant.defeats,
  winterclawDefeat: winterclaw.defeats,
  nightwingDefeat: nightwing.defeats,
  nightwingArrives: nightwing.arrives,
  /** He draws breath, and then his roar stops the people on towers. */
  tyrantBreath: tyrant.breath,
  tyrantRoars: tyrant.roars,
  /** He swallows a dino. */
  tyrantEats: tyrant.eats,
  /** A boss comes onto the map. */
  sailjawArrives: sailjaw.arrives,
  thunderfootArrives: thunderfoot.arrives,
  /** A huge foot lands. */
  stomp: thunderfoot.stomps,
  /** A slab of cliff breaks off and lands. */
  slab: thunderfoot.slab,
  winterclawArrives: winterclaw.arrives,
  /** Snow blows over the map. */
  blizzard: winterclaw.blizzard,
  /** Spikes of ice run to towers. */
  iceClaws: winterclaw.iceClaws,
  /** The river comes over its banks. */
  sailjawRoars: sailjaw.roars,
  broodMotherArrives: broodMother.arrives,
  bossStep: studio.tread,
  layEggs: broodMother.lays,
  hatch: broodMother.hatch,
  /** Her eggs have hatched, and she drives the others on. */
  broodMotherScreams: broodMother.screams,
  /** A dino that was hit runs. */
  charge,
  /** A dino drives the others on. */
  honk,
  spit,
  /** A dino bursts where it falls. */
  burst,
  /** A tail with a club hits a tower. */
  club,
  /** A dino goes below. */
  dig,
  /** A stone brings its tunnel down. */
  tunnelFalls,
  /** A dino lets go of the one it carried. */
  drop,
  /** A dino takes money, and loses it again when it is defeated. */
  steal,
  loot,
  /** A dino eats bones. */
  feed,
  scatter,
  freeze,
  /** The player breaks ice off a tower. */
  chipIce,
  /** A plate of a dino blocks a hit and falls off. */
  plate,
  /** A dino got through to the village: two low warnings of a horn. */
  lifeLost: {
    seconds: 0.7,
    play: () => (t) => {
      const [at, hertz] = t < 0.25 ? [t, 165] : [t - 0.25, 123.5];
      let tone = 0;
      for (let n = 1; n <= 6; n++) tone += sin(TURN * n * hertz * at) * exp(-0.5 * (n - 1));
      const end = t < 0.25 ? rise(0.25 - t, 0.03) : exp(-7 * at);
      return 0.14 * tone * rise(at, 0.015) * end;
    },
  },
  /** Three quick blows of a hammer. */
  build: {
    seconds: 0.45,
    play: () => (t) => 0.4 * (knock(t, 330) + knock(t - 0.11, 330) + 1.2 * knock(t - 0.22, 247)),
  },
  /** A blow, and three notes that rise. They are in the scale of the music. */
  upgrade: {
    seconds: 0.8,
    play: () => (t) =>
      0.3 * knock(t, 247) +
      0.15 * (ping(t - 0.06, 659, 9) + ping(t - 0.15, 988, 9) + ping(t - 0.24, 1319, 7)),
  },
  /** Coins on a pile. */
  sell: {
    seconds: 0.5,
    play: () => (t) =>
      0.12 * (ping(t, 2637, 16) + ping(t - 0.07, 3136, 16) + ping(t - 0.15, 2349, 12)),
  },
} as const satisfies Record<string, AnyEffect | readonly AnyEffect[]>;

export type EffectName = keyof typeof effects;
export const effectNames = Object.keys(effects) as EffectName[];

export function versionsOf(name: EffectName): readonly AnyEffect[] {
  const AnyEffect: AnyEffect | readonly AnyEffect[] = effects[name];
  return 'play' in AnyEffect ? [AnyEffect] : AnyEffect;
}

/** A studio mix already has its fade. The original mono voices fade as they are sampled. */
export function renderVersion({ seconds, play }: AnyEffect): Sound {
  const wave = play(createRng(1));
  if (typeof wave !== 'function') return wave;
  const sound = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let i = 0; i < sound.length; i++) {
    const t = i / SAMPLE_RATE;
    sound[i] = wave(t) * rise(seconds - t, 0.03);
  }
  return sound;
}

export interface EffectOptions {
  naturalTowers?: boolean;
  wildDinos?: boolean;
  refinedPots?: boolean;
}
export function renderEffect(
  name: EffectName,
  { naturalTowers, wildDinos }: EffectOptions = {},
): Sound[] {
  if (wildDinos) {
    const sounds = wildSounds(name);
    if (sounds) return sounds;
  }
  if (
    naturalTowers &&
    (name === 'throwSpear' || name === 'throwStone' || name === 'hit' || name === 'crash')
  )
    return towerSounds(name);
  return versionsOf(name).map(renderVersion);
}
