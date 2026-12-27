import type { EnemyGroup, LevelDef, WaveDef } from '../sim/types';
import {
  broodMother,
  compy,
  pachycephalosaurus,
  parasaurolophus,
  raptor,
  stegosaurus,
  triceratops,
} from './enemies';
import {
  crossing,
  horseshoe,
  loop,
  narrows,
  serpent,
  spiral,
  stampede,
  switchback,
  valley,
  waterhole,
} from './maps';
import { catapult, spearThrower, tarSprayer } from './towers';

const compys = (count: number, start = 0): EnemyGroup => ({
  enemy: compy,
  count,
  start,
  interval: 0.25,
});
const raptors = (count: number, start = 0, interval = 1.2): EnemyGroup => ({
  enemy: raptor,
  count,
  start,
  interval,
});
/** Running close together, raptors get past the stones of catapults, which would win alone. */
const pack = (count: number, start = 0): EnemyGroup => raptors(count, start, 0.8);
/** So close that spear throwers need to be many too. */
const densePack = (count: number, start = 0): EnemyGroup => raptors(count, start, 0.4);
/**
 * Walking close together, triceratops overrun spear throwers, which hit one at a time, while a stone
 * from a catapult hits several. Further apart, spear throwers would win alone.
 */
const tanks = (count: number, start = 0, interval = 0.75): EnemyGroup => ({
  enemy: triceratops,
  count,
  start,
  interval,
});
/** Even closer together. */
const herd = (count: number, start = 0): EnemyGroup => tanks(count, start, 0.6);

/** Far enough apart for spears to pick them off, as a hit sets each of them running. */
const brawlers = (count: number, start = 0, interval = 1): EnemyGroup => ({
  enemy: pachycephalosaurus,
  count,
  start,
  interval,
});

/** Spread out among the others, so that there is always one that drives them on. */
const trumpeters = (count: number, start = 0, interval = 3): EnemyGroup => ({
  enemy: parasaurolophus,
  count,
  start,
  interval,
});

/** Each needs six hits before any harm it, so a few of them keep many towers busy. */
const shields = (count: number, start = 0, interval = 1.2): EnemyGroup => ({
  enemy: stegosaurus,
  count,
  start,
  interval,
});

/** Few dinos in the first waves, as players start with little money and build up from what the waves pay. */
const valleyWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(4), compys(4, 6)],
  [raptors(3)],
  [compys(7), raptors(2, 6)],
  [raptors(4), compys(8, 5)],
  [tanks(1), compys(10, 7)],
  [tanks(1), pack(5, 6)],
  [compys(15), compys(11, 6), pack(10, 8)],
  [herd(3), raptors(12, 6, 0.6)],
  // In a clump, as spear throwers alone would win against a line.
  [tanks(7, 0, 0.25), compys(10, 4), compys(9, 10), densePack(11, 8), densePack(14, 15)],
];

/** Compys in a stream. */
const stream = (count: number, start: number, interval: number): EnemyGroup => ({
  ...compys(count, start),
  interval,
});

/** Compys all at once, with raptors behind that run through them. The next swarm comes when most of the last one is through. */
const swarm = (small: number, fast: number, start = 0): readonly EnemyGroup[] => [
  stream(small, start, 0.12),
  raptors(fast, start + 1.2, 0.2),
];

/**
 * Swarms, and nothing with much armor, as it stops the small stones of stone rain. They are so dense that spear throwers do not
 * win alone, and the raptors keep catapults from it. The net of stones is for the swarms. The tar pool holds the raptors that
 * run between them. A swarm pays for itself, so the waves pay little.
 */
const horseshoeWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(10), raptors(2, 6)],
  swarm(7, 5),
  swarm(9, 8),
  [...swarm(13, 10), ...swarm(13, 10, 15)],
  [...swarm(18, 15), ...swarm(18, 15, 14)],
  [...swarm(26, 22), ...swarm(26, 22, 12.5), ...swarm(26, 22, 25)],
  [
    ...[0, 27, 54, 81].flatMap((start) => swarm(33, 27, start)),
    ...[13, 40, 67].map((start) => raptors(18, start, 0.45)),
  ],
];

/**
 * Raptors in a long stream for the hunting pair, so far apart that a stone hits few of them, and herds for the big boulder.
 * The herds come late in a wave, as they draw the spears while raptors run past, which is hard on beginners.
 */
const switchbackWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(10), raptors(2, 6)],
  [raptors(10, 0, 0.98)],
  [raptors(19, 0, 0.74)],
  [raptors(30, 0, 0.72)],
  [raptors(55, 0, 0.55), herd(2, 25)],
  [raptors(105, 0, 0.48), herd(5, 40)],
  [raptors(230, 0, 0.42), herd(8, 35), herd(10, 85)],
];

/** So far apart that a stone never hits two, and single heavy throws are worth the most. */
const stragglers = (count: number, start = 0, interval = 3): EnemyGroup =>
  tanks(count, start, interval);

/**
 * Hardly anything but triceratops, as fast dinos would reward deep tar. The raptors keep catapults from winning alone. It
 * pays more than its neighbours, as a harpooner costs more than a wave pays there.
 */
const stampedeWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(6), raptors(2, 6)],
  [stragglers(1), compys(6, 6)],
  [stragglers(2, 0, 7), raptors(2, 5)],
  [stragglers(3, 0, 5.5), compys(5, 6)],
  [stragglers(8, 0, 4), compys(5, 5)],
  [stragglers(18), raptors(6, 3)],
  [stragglers(42, 0, 2.6), raptors(18, 2)],
];

/** One after the other, raptors outrun every stone, so catapults do not win alone. Closer together they reward deep tar. */
const line = (count: number, start: number, interval: number): EnemyGroup =>
  raptors(count, start, interval);

/** Pachycephalosaurus all at once, and again some seconds later. */
const clumps = (counts: readonly number[], every: number, interval: number) =>
  counts.map((count, i) => brawlers(count, i * every, interval));

/**
 * Hardly anything but Pachycephalosaurus. Their armor stops light hits, and charging they run through tar. They come in clumps,
 * in which boiling lava gets hot, while poison spears pick them off one by one.
 */
const waterholeWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(6), brawlers(1, 6)],
  [brawlers(3, 0, 2), compys(5, 5)],
  [brawlers(9, 0, 1.3), line(3, 4, 1.2)],
  [...clumps([9, 9], 9, 0.3), line(5, 3, 2.4)],
  [...clumps([24, 24], 14, 0.25), line(16, 3, 1.4)],
  [...clumps([36, 36, 38], 15, 0.2), line(36, 2, 1.3)],
  [...clumps([48, 48, 48, 48, 48], 16, 0.2), line(60, 1, 1.4)],
];

/**
 * Mostly Stegosaurus, whose plates waste strong hits. They are long, so any closer they would look like one. The raptors
 * keep catapults from winning alone, and the armor in the last wave keeps spear throwers from it.
 */
const narrowsWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(6), shields(1, 6)],
  [shields(2, 0, 3), compys(5, 5)],
  [shields(4, 0, 2), line(3, 4, 1.2)],
  [shields(6, 0, 1.7), line(4, 3, 3)],
  [shields(12, 0, 1.5), line(7, 3, 2.7)],
  [shields(25, 0, 1.4), line(16, 2, 2.2)],
  [shields(58, 0, 1.4), line(48, 1, 1.65), tanks(3, 20, 18), brawlers(11, 50, 0.5)],
];

/** Raptors all at once, and again some seconds later. */
const bursts = (count: number, starts: readonly number[]): readonly EnemyGroup[] =>
  starts.map((start) => raptors(count, start, 0.12));

/**
 * A stream of compys that Parasaurolophus hurry, for the queen's palm, and then bursts of raptors for the tar idol. The
 * triceratops come early in a wave. At its end they would cost the lives that tar cannot save. The dinos pay so much that the
 * waves pay little, or spear throwers would win alone.
 */
const serpentWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(8), trumpeters(1, 3)],
  [trumpeters(1), stream(6, 1, 1.14), tanks(1, 3), raptors(1, 2)],
  [trumpeters(2, 0, 5.94), stream(10, 1, 0.99), ...bursts(9, [14])],
  [trumpeters(3, 0, 5), stream(17, 1, 0.8), ...bursts(20, [17])],
  [trumpeters(4, 0, 4.3), stream(28, 1, 0.7), ...bursts(26, [20, 34])],
  [trumpeters(6, 0, 3.4), stream(40, 1, 0.57), tanks(2, 3, 5.5), ...bursts(42, [22, 36])],
  [
    trumpeters(10, 0, 1.8),
    stream(60, 1, 0.33),
    tanks(7, 3, 8),
    ...bursts(48, [32, 46, 60, 74, 88, 102]),
  ],
];

/** Compys all at once, and again some seconds later. */
const crowds = (count: number, starts: readonly number[]): readonly EnemyGroup[] =>
  starts.map((start) => stream(count, start, 0.15));

/**
 * Crowds of compys between the shields of Stegosaurus, for both the volcano and the rockslide. The raptors keep catapults from
 * winning alone, and a few triceratops far apart keep spear throwers from it, as do waves that pay little. More armor would
 * stop the small stones of the rockslide.
 */
const loopWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(8), shields(1, 4)],
  [shields(2, 0, 3), stream(8, 2, 0.3), raptors(1, 6)],
  [shields(4, 0, 3), stream(14, 1, 0.4), line(3, 2, 3)],
  [shields(8, 0, 2.5), stream(22, 1, 0.4), line(6, 2, 3)],
  [shields(18, 0, 1.9), ...crowds(24, [1, 12]), line(14, 2, 2.4)],
  [shields(40, 0, 1.5), ...crowds(30, [1, 13, 25, 37]), line(30, 2, 1.9), tanks(2, 14, 16)],
  [
    shields(120, 0, 1.4),
    ...crowds(30, [1, 15, 29, 43, 57, 71, 85, 99, 113, 127]),
    line(95, 2, 1.7),
    tanks(12, 16, 8.5),
  ],
];

/** How the last two levels begin, before their triceratops arrive. */
const calmStart: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(3)],
  [compys(10), raptors(3, 5)],
];

/** Dense herds of triceratops one after the other, each small enough for a huge boulder to hit all of it. */
const herds = (sizes: readonly number[], gap: number): readonly EnemyGroup[] =>
  sizes.map((size, i) => tanks(size, i * gap, 0.45));

/**
 * Every tower near a crossing attacks each dino twice, so far more triceratops come. The raptors run past the boulders, and
 * keep catapults from winning alone. Compys and Parasaurolophus would make other upgrades better than Giant boulders here.
 */
const crossingWaves: readonly WaveDef[] = [
  ...calmStart,
  [...herds([1], 0), raptors(2, 2, 7.5)],
  [...herds([3], 0), raptors(3, 2, 5.5), shields(1, 6)],
  [...herds([4, 4], 9.8), raptors(6, 2, 4.25)],
  [...herds([6, 6, 5], 8.8), raptors(9, 2, 3.5), shields(2, 6, 6)],
  [...herds([7, 7, 7, 7, 7, 7], 7.7), raptors(17, 2, 2.9), shields(3, 8, 9)],
  [...herds([7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 3], 7), raptors(35, 2, 2.5), shields(3, 14, 20)],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(1), raptors(4, 3)],
  [raptors(5), brawlers(2, 4), compys(18, 5), herd(2, 6), trumpeters(1, 7)],
  [herd(4), shields(1, 4), compys(20, 6), pack(9, 12), brawlers(6, 8, 0.8)],
  [
    compys(13),
    compys(13, 12),
    pack(9, 22),
    brawlers(12, 14),
    herd(10, 6),
    shields(3, 9),
    trumpeters(2, 8),
  ],
  [
    tanks(32, 0, 1.6),
    shields(5, 3, 7),
    raptors(8, 2, 0.6),
    raptors(8, 40, 0.6),
    trumpeters(3, 5, 14),
    brawlers(10, 14, 0.9),
    brawlers(10, 38, 0.9),
  ],
  [
    // First, so that the others soon overtake her and draw the shots.
    { enemy: broodMother, count: 1, start: 0, interval: 0 },
    tanks(104, 0, 1.4),
    shields(10, 4, 12),
    pack(30, 20),
    trumpeters(6, 6, 24),
    brawlers(24, 24, 5),
  ],
];

/** What the levels have in common. */
const common = {
  theme: 'jungle',
  towers: [spearThrower, catapult, tarSprayer],
  // Far enough for the trees to hide a triceratops when it appears.
  approach: 3.5,
  startingLives: 20,
  refundPercent: 70,
  fullRefundSeconds: 5,
  waveBreakSeconds: 10,
  startWaitSeconds: 2,
  earlyStartBonus: 10,
  lateStartBonus: 1,
  bonusFadeShare: 0.5,
} satisfies Partial<LevelDef>;

export const valleyLevel: LevelDef = {
  ...common,
  id: 'valley',
  name: 'Valley',
  map: valley,
  startingMoney: 240,
  waveRewards: [50, 55, 65, 70, 75, 80, 90, 95, 100],
  waves: valleyWaves,
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  teaches: ['stoneNet', 'tarPool'],
  startingMoney: 110,
  waveRewards: [5, 5, 5, 5, 5, 5, 5, 5, 5],
  waves: horseshoeWaves,
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  teaches: ['huntingPair', 'bigBoulder'],
  startingMoney: 255,
  waveRewards: [33, 33, 33, 33, 33, 33, 33, 33, 33],
  waves: switchbackWaves,
};

export const stampedeLevel: LevelDef = {
  ...common,
  id: 'stampede',
  name: 'Stampede',
  map: stampede,
  teaches: ['harpooner', 'bitterBrew'],
  startingMoney: 245,
  waveRewards: [41, 46, 61, 76, 76, 76, 76, 76, 81],
  waves: stampedeWaves,
};

export const waterholeLevel: LevelDef = {
  ...common,
  id: 'waterhole',
  name: 'Waterhole',
  map: waterhole,
  teaches: ['poisonSpears', 'boilingLava'],
  startingMoney: 230,
  waveRewards: [35, 40, 45, 55, 55, 45, 35, 35, 35],
  waves: waterholeWaves,
};

export const narrowsLevel: LevelDef = {
  ...common,
  id: 'narrows',
  name: 'Narrows',
  map: narrows,
  teaches: ['huntingParty', 'hornetNest'],
  startingMoney: 190,
  waveRewards: [29, 29, 34, 39, 34, 34, 24, 24, 24],
  waves: narrowsWaves,
};

export const loopLevel: LevelDef = {
  ...common,
  id: 'loop',
  name: 'Loop',
  map: loop,
  teaches: ['volcano', 'rockslide'],
  startingMoney: 140,
  waveRewards: [6, 11, 16, 21, 21, 21, 16, 11, 11],
  waves: loopWaves,
};

export const serpentLevel: LevelDef = {
  ...common,
  id: 'serpent',
  name: 'Serpent',
  map: serpent,
  teaches: ['queensPalm', 'tarIdol'],
  startingMoney: 150,
  waveRewards: [4, 9, 14, 24, 24, 24, 19, 14, 14],
  waves: serpentWaves,
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  teaches: ['quakeTrebuchet', 'boneBallista'],
  startingMoney: 150,
  waveRewards: [20, 20, 25, 25, 30, 30, 35, 35, 40],
  waves: crossingWaves,
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  teaches: ['witchDoctor', 'frogRider'],
  startingMoney: 155,
  waveRewards: [21, 21, 26, 26, 31, 36, 41, 41, 46],
  waves: spiralWaves,
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  stampedeLevel,
  waterholeLevel,
  narrowsLevel,
  loopLevel,
  serpentLevel,
  crossingLevel,
  spiralLevel,
];
