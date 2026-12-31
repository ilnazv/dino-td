import {
  ankylosaurus,
  baryonyx,
  broodMother,
  coelophysis,
  compy,
  cryolophosaurus,
  dilophosaurus,
  dimetrodon,
  halszkaraptor,
  kentrosaurus,
  leaellynasaura,
  nightwing,
  oldSailjaw,
  oryctodromeus,
  pachycephalosaurus,
  pachyrhinosaurus,
  parasaurolophus,
  pteranodon,
  raptor,
  sinosauropteryx,
  stegosaurus,
  thunderfoot,
  triceratops,
  troodon,
  tyrantKing,
  winterclaw,
} from '../../src/data/enemies';
import { horseshoeLevel, valleyLevel } from '../../src/data/levels';
import type { EnemyDef, EnemyGroup, LevelDef, TowerDef } from '../../src/sim/types';
import { type Plan, play } from './play';

/** Many dinos of one kind, which pay nothing and all count the same. */
const crowd = (enemy: EnemyDef, count: number, interval: number): EnemyGroup => ({
  enemy: { ...enemy, reward: 0, livesLost: 1 },
  count,
  interval,
  start: 0,
});

/** The crowd of each kind of dino that upgrades are tried on. Triceratops come one at a time, and close together in a herd. */
export const crowds = {
  compy: [crowd(compy, 300, 0.06)],
  raptor: [crowd(raptor, 100, 0.3)],
  triceratops: [crowd(triceratops, 14, 2.5)],
  herd: [crowd(triceratops, 24, 0.7)],
  pachycephalosaurus: [crowd(pachycephalosaurus, 70, 0.5)],
  parasaurolophus: [crowd(parasaurolophus, 60, 0.6)],
  stegosaurus: [crowd(stegosaurus, 35, 0.8)],
  /** Those of the river, on roads without one. */
  baryonyx: [crowd(baryonyx, 45, 0.7)],
  halszkaraptor: [crowd(halszkaraptor, 260, 0.07)],
  dilophosaurus: [crowd(dilophosaurus, 70, 0.5)],
  /** Those of the highlands, on roads without soft ground. */
  oryctodromeus: [crowd(oryctodromeus, 260, 0.07)],
  ankylosaurus: [crowd(ankylosaurus, 14, 2.5)],
  pteranodon: [crowd(pteranodon, 60, 0.4)],
  leaellynasaura: [crowd(leaellynasaura, 130, 0.25)],
  /** One of the last world, which has nothing to steal here once the money is spent. */
  troodon: [crowd(troodon, 80, 0.45)],
  /** With others among them, whose bones they eat. */
  coelophysis: [crowd(coelophysis, 60, 0.5), crowd(compy, 120, 0.25)],
  cryolophosaurus: [crowd(cryolophosaurus, 30, 1)],
  /** Close enough to press together. */
  sinosauropteryx: [crowd(sinosauropteryx, 100, 0.25)],
  /** Each with some beside it that it guards, which is what it is for. */
  pachyrhinosaurus: [crowd(pachyrhinosaurus, 14, 2.4), crowd(raptor, 40, 0.84)],
  /** With others around them, whom they heal. */
  dimetrodon: [crowd(dimetrodon, 16, 1.8), crowd(raptor, 60, 0.48)],
  kentrosaurus: [crowd(kentrosaurus, 45, 0.7)],
  broodMother: [crowd(broodMother, 1, 0)],
  oldSailjaw: [crowd(oldSailjaw, 1, 0)],
  thunderfoot: [crowd(thunderfoot, 1, 0)],
  tyrantKing: [crowd(tyrantKing, 1, 0)],
  winterclaw: [crowd(winterclaw, 1, 0)],
  nightwing: [crowd(nightwing, 1, 0)],
  /** Those that soak up the hits meant for the compys. */
  compysAndStegosaurus: [crowd(compy, 200, 0.12), crowd(stegosaurus, 20, 1.2)],
} as const satisfies Record<string, readonly EnemyGroup[]>;
export type Crowd = keyof typeof crowds;

/** Basic towers only. The best of them is what an upgrade is compared with. */
const basicPlans: readonly Plan[] = [
  { name: 'spears', buy: ['tar', 'spear', 'spear', 'spear', 'spear'] },
  { name: 'catapults', buy: ['tar', 'catapult', 'catapult', 'catapult', 'catapult'] },
  { name: 'both', buy: ['tar', 'spear', 'catapult', 'spear', 'catapult'] },
];

/** Buys the first upgrade of a branch of the spear thrower again and again, or both of them. */
export const spearPlan = (first: string, second?: string): Plan => ({
  name: second ?? first,
  buy: second
    ? ['tar', 'spear', first, 'catapult', second]
    : ['tar', 'spear', first, 'catapult', 'spear', first],
});

/** The same for the catapult. */
export const catapultPlan = (first: string, second?: string): Plan => ({
  name: second ?? first,
  buy: second
    ? ['tar', 'catapult', first, 'spear', second]
    : ['tar', 'catapult', first, 'spear', 'catapult', first],
});

/**
 * The tar sprayer needs others that do the harm. So these are several plans, one for each mix of basic towers next to it,
 * and the best one counts, as with the basic towers.
 */
export const tarPlans = (first: string, second?: string): readonly Plan[] =>
  basicPlans.map(({ name, buy: [tar = 'tar', one = '', ...others] }) => ({
    name: `${second ?? first} and ${name}`,
    buy: [tar, one, first, ...(second ? [second] : []), ...others],
  }));

/** Without objects, so that nothing but the road matters. */
const roads: readonly LevelDef[] = [valleyLevel, horseshoeLevel].map((level) => ({
  ...level,
  map: { ...level.map, obstacles: [] },
  waveRewards: [],
}));
const LEAST = 150;
const MOST = 4000;
const STEP = 1.12;
/** The share of a crowd that may get through. */
const LEAK = 0.1;

/** The least money with which a plan stops a crowd, on average over two roads. */
function moneyNeeded(plan: Plan, kind: Crowd, towers: readonly TowerDef[]): number {
  const groups = crowds[kind];
  const count = groups.reduce((sum, group) => sum + group.count, 0);
  const lives = count * 2;
  const needed = roads.map((road) => {
    for (let money = LEAST; money < MOST; money = Math.round(money * STEP)) {
      const level = {
        ...road,
        towers,
        startingMoney: money,
        startingLives: lives,
        waves: [groups],
      };
      if (lives - play(level, plan, 1).lives <= count * LEAK) return money;
    }
    return MOST;
  });
  return needed.reduce((sum, money) => sum + money, 0) / needed.length;
}

const basics = new Map<Crowd, number>();

/**
 * The money that the best of these plans needs to stop a crowd, as a share of what the best basic towers need. Below 1,
 * it is better than them for the same money.
 */
export function shareOfBasics(
  plans: Plan | readonly Plan[],
  kind: Crowd,
  towers = valleyLevel.towers,
): number {
  const basic =
    basics.get(kind) ??
    Math.min(...basicPlans.map((each) => moneyNeeded(each, kind, valleyLevel.towers)));
  basics.set(kind, basic);
  const needed = [plans].flat().map((plan) => moneyNeeded(plan, kind, towers));
  return Math.min(...needed) / basic;
}
