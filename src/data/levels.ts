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
import { crossing, horseshoe, spiral, switchback, valley } from './maps';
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
  [herd(8), compys(30, 3), compys(28, 9), raptors(29, 12), brawlers(7, 14)],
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
  [herd(9), compys(29, 3), compys(26, 9), raptors(25, 12), trumpeters(2, 5), brawlers(5, 14)],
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
  [herd(3), shields(1, 4), compys(30, 6)],
  [
    compys(30),
    compys(30, 4),
    pack(11, 8),
    brawlers(4, 12),
    herd(12, 6),
    shields(3, 9),
    trumpeters(2, 8),
  ],
  [herd(56), shields(8, 3), densePack(23, 6), trumpeters(4, 5)],
  [
    herd(105),
    shields(14, 4),
    compys(35, 3),
    compys(35, 9),
    densePack(68, 12),
    trumpeters(6, 6),
    brawlers(14, 16),
  ],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(1), raptors(4, 3)],
  [raptors(6), brawlers(2, 4), compys(22, 5), herd(2, 6), trumpeters(1, 7)],
  [herd(5), shields(1, 4), compys(28, 6)],
  [
    compys(45),
    compys(45, 4),
    pack(18, 8),
    brawlers(5, 12),
    herd(18, 6),
    shields(4, 9),
    trumpeters(3, 8),
  ],
  [herd(104), shields(11, 3), densePack(55, 6), trumpeters(5, 5)],
  [
    // First, so that the others soon overtake her and draw the shots.
    { enemy: broodMother, count: 1, start: 0, interval: 0 },
    herd(125),
    shields(18, 4),
    compys(45, 3),
    compys(45, 9),
    densePack(104, 14),
    trumpeters(8, 6),
    brawlers(20, 18),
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
  earlyStartBonus: 2,
} satisfies Partial<LevelDef>;

export const valleyLevel: LevelDef = {
  ...common,
  id: 'valley',
  name: 'Valley',
  map: valley,
  startingMoney: 330,
  waveRewards: [70, 75, 85, 90, 95, 100, 110, 115, 120],
  waves: valleyWaves,
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  startingMoney: 300,
  waveRewards: [80, 85, 90, 95, 100, 100, 105, 110, 115],
  waves: horseshoeWaves,
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  startingMoney: 280,
  waveRewards: [70, 75, 75, 80, 80, 85, 85, 90, 90],
  waves: switchbackWaves,
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  startingMoney: 180,
  waveRewards: [30, 30, 35, 35, 40, 40, 45, 45, 50],
  waves: crossingWaves,
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  startingMoney: 160,
  waveRewards: [30, 35, 40, 40, 45, 50, 55, 60, 65],
  waves: spiralWaves,
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  crossingLevel,
  spiralLevel,
];
