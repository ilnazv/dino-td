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
import { crossing, horseshoe, spiral, stampede, switchback, valley } from './maps';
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
  [compys(18), compys(13, 6), pack(12, 8)],
  [herd(4), raptors(14, 6, 0.6)],
  [herd(7), compys(12, 4), compys(10, 10), densePack(13, 8), densePack(16, 15)],
];

const horseshoeWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(4), compys(4, 6)],
  [raptors(3)],
  [compys(7), raptors(2, 6)],
  [raptors(3), compys(8, 5), brawlers(2, 7)],
  [tanks(1), compys(11, 6)],
  [tanks(1), pack(5, 6), brawlers(2, 9)],
  [compys(24), compys(18, 5), pack(14, 8), tanks(1, 10)],
  [herd(5), pack(12, 6), brawlers(5, 9)],
  [herd(8), compys(27, 3), compys(25, 9), raptors(29, 12), brawlers(7, 14)],
];

const switchbackWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(5), compys(5, 6)],
  [raptors(3)],
  [compys(7), raptors(2, 6)],
  [raptors(4), compys(8, 5)],
  [tanks(1), compys(10, 6), trumpeters(1, 7)],
  [tanks(1), pack(5, 6), brawlers(2, 9)],
  [compys(22), compys(17, 4), pack(11, 8), tanks(1, 10), trumpeters(2, 8)],
  [herd(6), pack(12, 5), trumpeters(1, 2), brawlers(3, 9)],
  [herd(9), compys(20, 3), compys(20, 11), raptors(25, 13), trumpeters(2, 5), brawlers(5, 16)],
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
  [stragglers(4, 0, 5.5), compys(5, 6)],
  [stragglers(9, 0, 4), compys(5, 5)],
  [stragglers(18), raptors(6, 3)],
  [stragglers(42, 0, 2.6), raptors(18, 2)],
];

/** How the last two levels begin, before their triceratops arrive. */
const calmStart: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(3)],
  [compys(10), raptors(3, 5)],
];

/**
 * Every tower near a crossing attacks each dino twice, so far more triceratops come, and raptors in
 * packs at the end.
 */
const crossingWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(1), raptors(4, 4)],
  [raptors(4), brawlers(2, 3), compys(19, 6), herd(1, 8), trumpeters(1, 7)],
  [herd(3), shields(1, 4), compys(24, 6), pack(6, 12)],
  [
    compys(13),
    compys(12, 9),
    pack(8, 16),
    brawlers(3, 18),
    herd(9, 6),
    shields(2, 9),
    trumpeters(2, 8),
  ],
  [tanks(36, 0, 1.1), shields(6, 3, 5), raptors(18, 2, 0.6), trumpeters(3, 5, 9)],
  [tanks(52, 0, 1.6), shields(8, 4, 9), pack(60, 14), trumpeters(4, 6, 20), brawlers(8, 26, 8)],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(1), raptors(4, 3)],
  [raptors(5), brawlers(2, 4), compys(18, 5), herd(2, 6), trumpeters(1, 7)],
  [herd(4), shields(1, 4), compys(20, 6), pack(9, 12)],
  [
    compys(13),
    compys(13, 12),
    pack(9, 22),
    brawlers(4, 14),
    herd(10, 6),
    shields(3, 9),
    trumpeters(2, 8),
  ],
  [
    tanks(34, 0, 1.4),
    shields(5, 3, 7),
    raptors(16, 2, 0.6),
    raptors(12, 40, 0.6),
    trumpeters(3, 5, 14),
  ],
  [
    // First, so that the others soon overtake her and draw the shots.
    { enemy: broodMother, count: 1, start: 0, interval: 0 },
    tanks(74, 0, 1.95),
    shields(12, 4, 10),
    pack(90, 20),
    trumpeters(6, 6, 24),
    brawlers(12, 24, 10),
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
  waveRewards: [45, 50, 60, 65, 70, 75, 85, 90, 95],
  waves: valleyWaves,
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  teaches: 'stoneNet',
  startingMoney: 240,
  waveRewards: [40, 45, 50, 55, 60, 60, 65, 70, 75],
  waves: horseshoeWaves,
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  teaches: 'tarPool',
  startingMoney: 230,
  waveRewards: [35, 40, 40, 45, 45, 50, 50, 55, 55],
  waves: switchbackWaves,
};

export const stampedeLevel: LevelDef = {
  ...common,
  id: 'stampede',
  name: 'Stampede',
  map: stampede,
  teaches: 'harpooner',
  startingMoney: 250,
  waveRewards: [45, 50, 65, 80, 80, 80, 80, 80, 85],
  waves: stampedeWaves,
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  teaches: 'bigBoulder',
  startingMoney: 200,
  waveRewards: [30, 30, 35, 35, 40, 40, 45, 45, 50],
  waves: crossingWaves,
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  teaches: 'bitterBrew',
  startingMoney: 180,
  waveRewards: [30, 35, 40, 40, 45, 50, 55, 60, 65],
  waves: spiralWaves,
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  stampedeLevel,
  crossingLevel,
  spiralLevel,
];
