import { type EffectName, versionsOf } from '../audio/effects';
import { hasWildSound } from '../audio/wildSounds';

interface Limit {
  /** Seconds from one to the next at least, while little else is heard. */
  readonly gap: number;
  /** How many can sound at once. */
  readonly most: number;
}

/** Each kind has limits of its own, so that many spears never keep a lost life from being heard. */
const limits: Readonly<Record<EffectName, Limit>> = {
  throwSpear: { gap: 0.25, most: 2 },
  throwStone: { gap: 0.15, most: 2 },
  hit: { gap: 0.25, most: 2 },
  crash: { gap: 0.14, most: 3 },
  stamp: { gap: 0.2, most: 2 },
  geyser: { gap: 0.4, most: 2 },
  compyDefeat: { gap: 0.09, most: 3 },
  raptorDefeat: { gap: 0.12, most: 2 },
  triceratopsDefeat: { gap: 0.2, most: 2 },
  pachycephalosaurusDefeat: { gap: 0.14, most: 2 },
  parasaurolophusDefeat: { gap: 0.2, most: 2 },
  stegosaurusDefeat: { gap: 0.2, most: 2 },
  baryonyxDefeat: { gap: 0.2, most: 2 },
  halszkaraptorDefeat: { gap: 0.09, most: 3 },
  dilophosaurusDefeat: { gap: 0.2, most: 2 },
  oryctodromeusDefeat: { gap: 0.09, most: 3 },
  ankylosaurusDefeat: { gap: 0.2, most: 2 },
  pteranodonDefeat: { gap: 0.13, most: 2 },
  troodonDefeat: { gap: 0.14, most: 2 },
  coelophysisDefeat: { gap: 0.12, most: 2 },
  cryolophosaurusDefeat: { gap: 0.15, most: 3 },
  sinosauropteryxDefeat: { gap: 0.1, most: 3 },
  pachyrhinosaurusDefeat: { gap: 0.2, most: 2 },
  leaellynasauraDefeat: { gap: 0.16, most: 2 },
  dimetrodonDefeat: { gap: 0.2, most: 2 },
  kentrosaurusDefeat: { gap: 0.2, most: 2 },
  broodMotherDefeat: { gap: 0.5, most: 1 },
  sailjawDefeat: { gap: 0.5, most: 1 },
  tyrantDefeat: { gap: 0.5, most: 1 },
  winterclawDefeat: { gap: 0.5, most: 1 },
  winterclawArrives: { gap: 0.5, most: 1 },
  nightwingDefeat: { gap: 0.5, most: 1 },
  nightwingArrives: { gap: 0.5, most: 1 },
  tyrantBreath: { gap: 0.5, most: 1 },
  tyrantRoars: { gap: 0.5, most: 1 },
  tyrantEats: { gap: 0.5, most: 1 },
  blizzard: { gap: 0.5, most: 1 },
  iceClaws: { gap: 0.5, most: 1 },
  sailjawArrives: { gap: 0.5, most: 1 },
  thunderfootDefeat: { gap: 0.5, most: 1 },
  stomp: { gap: 0.5, most: 1 },
  slab: { gap: 0.2, most: 2 },
  thunderfootArrives: { gap: 0.5, most: 1 },
  sailjawRoars: { gap: 0.5, most: 1 },
  broodMotherArrives: { gap: 0.5, most: 1 },
  bossStep: { gap: 0.3, most: 1 },
  layEggs: { gap: 0.5, most: 1 },
  hatch: { gap: 0.5, most: 1 },
  broodMotherScreams: { gap: 0.5, most: 1 },
  charge: { gap: 0.3, most: 2 },
  honk: { gap: 0.6, most: 2 },
  drop: { gap: 0.2, most: 2 },
  dig: { gap: 0.25, most: 2 },
  tunnelFalls: { gap: 0.3, most: 1 },
  spit: { gap: 0.15, most: 3 },
  burst: { gap: 0.12, most: 2 },
  club: { gap: 0.2, most: 2 },
  steal: { gap: 0.2, most: 2 },
  loot: { gap: 0.3, most: 2 },
  feed: { gap: 0.25, most: 2 },
  freeze: { gap: 0.15, most: 2 },
  chipIce: { gap: 0.04, most: 3 },
  scatter: { gap: 0.4, most: 1 },
  plate: { gap: 0.2, most: 3 },
  lifeLost: { gap: 0.35, most: 1 },
  build: { gap: 0.05, most: 2 },
  upgrade: { gap: 0.05, most: 2 },
  sell: { gap: 0.05, most: 2 },
};
/** How much quieter each one is than the one of its kind that already sounds. */
const QUIETER = 0.7;

/** The sounds of a fight. The more of them were heard in the last second, the rarer and quieter they get. */
const fighting: ReadonlySet<EffectName> = new Set<EffectName>([
  ...(['throwSpear', 'throwStone', 'hit', 'crash', 'stamp'] as const),
  ...([
    'compyDefeat',
    'raptorDefeat',
    'triceratopsDefeat',
    'pachycephalosaurusDefeat',
    'parasaurolophusDefeat',
    'stegosaurusDefeat',
    'baryonyxDefeat',
    'halszkaraptorDefeat',
    'dilophosaurusDefeat',
    'kentrosaurusDefeat',
    'burst',
    'oryctodromeusDefeat',
    'dimetrodonDefeat',
    'ankylosaurusDefeat',
    'pteranodonDefeat',
    'troodonDefeat',
    'coelophysisDefeat',
    'cryolophosaurusDefeat',
    'sinosauropteryxDefeat',
    'pachyrhinosaurusDefeat',
    'leaellynasauraDefeat',
    'charge',
    'honk',
    'dig',
    'drop',
    'tunnelFalls',
    'spit',
    'club',
    'steal',
    'loot',
    'feed',
    'scatter',
    'freeze',
    'plate',
  ] as const),
]);
/** So many a second change nothing yet. */
const FEW = 3;
/** How much longer the gaps get with each one more, and how much quieter the sounds. */
const RARER = 0.6;
const SOFTER = 0.92;

/** Decides which effects are played when a lot happens at once. */
export class Crowd {
  constructor(private readonly wildDinos = false) {}
  private readonly starts = new Map<EffectName, number[]>();
  /** When the sounds of fighting in the last second started. */
  private recent: number[] = [];

  /** How loud to play an effect now, or 0 to leave it out. `now` is in seconds. */
  admit(
    effect: EffectName,
    now: number,
    seconds = Math.max(...versionsOf(effect).map((v) => v.seconds)),
  ): number {
    const { gap, most } = limits[effect];
    this.recent = this.recent.filter((start) => now - start < 1);
    const crowded = fighting.has(effect) ? Math.max(0, this.recent.length - FEW) : 0;
    const starts = this.starts.get(effect) ?? [];
    const last = starts.at(-1);
    if (last !== undefined && now - last < gap * (1 + RARER * crowded)) return 0;
    const sounding = starts.filter((start) => now - start < seconds);
    if (sounding.length >= most) return 0;
    this.starts.set(effect, [...sounding, now]);
    if (fighting.has(effect)) this.recent.push(now);
    // Leave room for the rest of the battle under the longer stereo calls.
    const gain = this.wildDinos && hasWildSound(effect) ? 0.82 : 1;
    return gain * QUIETER ** sounding.length * SOFTER ** crowded;
  }
}
