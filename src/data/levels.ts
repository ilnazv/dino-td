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
  [compys(14), compys(10, 6), pack(9, 8)],
  [herd(3), raptors(11, 6, 0.6)],
  // Raptors in a line keep catapults from the herd. It is in a clump, as spear throwers alone would win against a line.
  [pack(11), tanks(7, 4, 0.25), compys(9, 4), compys(8, 10), densePack(10, 8), densePack(13, 15)],
];

/** Compys in a stream. */
const stream = (count: number, start: number, interval: number): EnemyGroup => ({
  ...compys(count, start),
  interval,
});

/** Compys all at once, with raptors behind that run through them. The next swarm comes when most of the last one is through. */
const swarm = (small: number, fast: number, start = 0, interval = 0.2): readonly EnemyGroup[] => [
  stream(small, start, 0.12),
  raptors(fast, start + 1.2, interval),
];
/** Its raptors run so close together that spear throwers do not win alone, even with every bonus for starting early. */
const denseSwarm = (small: number, fast: number, start = 0) => swarm(small, fast, start, 0.14);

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
  [...denseSwarm(18, 15), ...denseSwarm(18, 15, 14)],
  [...denseSwarm(26, 22), ...denseSwarm(26, 22, 12.5), ...denseSwarm(26, 22, 25)],
  [
    ...[0, 27, 54, 81].flatMap((start) => denseSwarm(33, 27, start)),
    ...[13, 40, 67].map((start) => raptors(18, start, 0.315)),
  ],
];

/**
 * Raptors in a long stream for the hunting pair, so far apart that a stone hits few of them, and herds for the big boulder.
 * The herds come only in the last wave, as they draw the spears while raptors run past, which is hard on beginners. Raptors
 * pay for themselves, so the waves pay little.
 */
const switchbackWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(10), raptors(2, 6)],
  [raptors(10, 0, 0.98)],
  [raptors(19, 0, 0.74)],
  [raptors(28, 0, 0.75)],
  [raptors(50, 0, 0.65)],
  [raptors(95, 0, 0.55)],
  [raptors(300, 0, 0.4), herd(7, 50), herd(7, 105)],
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
  [stragglers(4, 0, 5), compys(5, 6)],
  [stragglers(10, 0, 3.6), compys(5, 5)],
  [stragglers(26, 0, 2.7), raptors(8, 3)],
  [stragglers(62, 0, 2.2), raptors(24, 2)],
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
  [...clumps([24, 24], 14, 0.5), line(16, 3, 1.4)],
  [...clumps([36, 36, 38], 15, 0.4), line(36, 2, 1.3)],
  [...clumps([48, 48, 48, 48, 48], 16, 0.4), line(60, 1, 1.4)],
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

/**
 * A stream of raptors for the tar idol, and behind them Parasaurolophus for the queen's palm. They have to come last, as tar
 * does not hold the raptors that they hurry. The herd at the end keeps spear throwers from winning alone.
 */
const serpentWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(8), trumpeters(1, 4)],
  [raptors(10, 0, 0.98), trumpeters(1, 8)],
  [raptors(19, 0, 0.74), trumpeters(2, 13, 2)],
  [raptors(31, 0, 0.59), trumpeters(4, 18, 1.6)],
  [raptors(48, 0, 0.42), trumpeters(15, 25, 1.3)],
  [raptors(111, 0, 0.3), trumpeters(39, 42, 1), tanks(3, 5, 9)],
  [raptors(255, 0, 0.26), trumpeters(145, 82, 0.8), herd(10, 75), stream(40, 84, 0.5)],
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
  [shields(12, 0, 2), stream(22, 1, 0.4), line(6, 2, 3)],
  [shields(28, 0, 1.6), ...crowds(24, [1, 12]), line(14, 2, 2.4)],
  [shields(62, 0, 1.4), ...crowds(30, [1, 13, 25, 37, 49, 61]), line(40, 2, 1.9), tanks(8, 6, 9)],
  [
    shields(185, 0, 1.4),
    ...crowds(
      30,
      Array.from({ length: 17 }, (_, i) => 1 + 13 * i),
    ),
    line(135, 2, 1.7),
    tanks(34, 8, 6.5),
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
  [...herds([3, 3], 9), raptors(3, 2, 5.5)],
  [...herds([6, 6, 6, 6], 9), raptors(8, 2, 4)],
  [...herds(Array(7).fill(7), 7.6), raptors(14, 2, 3.6), shields(3, 6, 8)],
  [...herds(Array(13).fill(7), 7.4), raptors(36, 2, 2.6), shields(5, 8, 9)],
  [...herds(Array(28).fill(7), 7), raptors(78, 2, 2.5), shields(6, 14, 20)],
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
  startingMoney: 120,
  waveRewards: [5, 5, 5, 5, 5, 5, 5, 5, 5],
  waves: horseshoeWaves,
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  teaches: ['huntingPair', 'bigBoulder'],
  startingMoney: 265,
  waveRewards: [15, 15, 15, 15, 15, 15, 15, 15, 15],
  waves: switchbackWaves,
};

export const stampedeLevel: LevelDef = {
  ...common,
  id: 'stampede',
  name: 'Stampede',
  map: stampede,
  teaches: ['harpooner', 'bitterBrew'],
  startingMoney: 270,
  waveRewards: [32, 37, 52, 67, 67, 67, 67, 67, 72],
  waves: stampedeWaves,
};

export const waterholeLevel: LevelDef = {
  ...common,
  id: 'waterhole',
  name: 'Waterhole',
  map: waterhole,
  teaches: ['poisonSpears', 'boilingLava'],
  startingMoney: 230,
  waveRewards: [40, 45, 50, 60, 60, 50, 40, 40, 40],
  waves: waterholeWaves,
};

export const narrowsLevel: LevelDef = {
  ...common,
  id: 'narrows',
  name: 'Narrows',
  map: narrows,
  teaches: ['huntingParty', 'hornetNest'],
  startingMoney: 190,
  waveRewards: [23, 23, 28, 33, 28, 28, 18, 18, 18],
  waves: narrowsWaves,
};

export const loopLevel: LevelDef = {
  ...common,
  id: 'loop',
  name: 'Loop',
  map: loop,
  teaches: ['volcano', 'rockslide'],
  startingMoney: 140,
  waveRewards: [14, 16, 21, 26, 26, 26, 21, 16, 16],
  waves: loopWaves,
};

export const serpentLevel: LevelDef = {
  ...common,
  id: 'serpent',
  name: 'Serpent',
  map: serpent,
  teaches: ['queensPalm', 'tarIdol'],
  startingMoney: 200,
  waveRewards: [3, 7, 12, 22, 22, 22, 17, 12, 12],
  waves: serpentWaves,
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  teaches: ['quakeTrebuchet', 'boneBallista'],
  startingMoney: 140,
  waveRewards: [46, 46, 51, 51, 56, 56, 61, 61, 66],
  waves: crossingWaves,
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  teaches: ['witchDoctor', 'frogRider'],
  startingMoney: 170,
  waveRewards: [24, 24, 29, 29, 34, 39, 32, 29, 30],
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
