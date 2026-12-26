import type { Attack, TowerDef } from '../../sim/types';
import { type Branch, type Level, type Tower, towers } from '../upgrades';

/** What an upgrade changes, as numbers that can be compared. A number it does not name stays as it was. */
export interface Numbers {
  readonly throwers?: number;
  readonly damage?: number;
  readonly perSecond?: number;
  readonly range?: number;
  readonly within?: number;
  readonly slow?: number;
  readonly lasting?: number;
}
interface Facts {
  readonly numbers: Numbers;
  /** What cannot be said with a number. */
  readonly special?: string;
}
export type Dino = 'compy' | 'raptor' | 'triceratops';

/** The names of the numbers, in the order they are shown. */
export const labels: readonly (readonly [keyof Numbers, string, string])[] = [
  ['throwers', 'Throwers', ''],
  ['damage', 'Damage', ''],
  ['lasting', 'Lasting harm', ' / s'],
  ['perSecond', 'Shots per second', ''],
  ['within', 'Hits within', ''],
  ['slow', 'Slows by', '%'],
  ['range', 'Range', ''],
];

const basics: Record<string, Numbers> = {
  spear: { throwers: 1, damage: 11, perSecond: 2, range: 2.5 },
  catapult: { throwers: 1, damage: 25, perSecond: 0.5, within: 1, range: 3.5 },
  tar: { slow: 40, range: 2 },
};
const facts: Record<string, readonly [Facts, Facts]> = {
  harpoon: [
    { numbers: { damage: 30, perSecond: 1, range: 3 }, special: 'Ignores armor' },
    {
      numbers: { damage: 70, perSecond: 0.6, range: 3.5 },
      special: 'Hits up to 3 dinos in a line',
    },
  ],
  party: [{ numbers: { throwers: 2 } }, { numbers: { throwers: 3, damage: 12, perSecond: 2.2 } }],
  poison: [
    { numbers: { damage: 8, lasting: 12 }, special: 'Poison lasts 3 s and ignores armor' },
    { numbers: { damage: 10, lasting: 18 }, special: 'Lasts 4 s, spreads when a dino dies' },
  ],
  boulder: [
    { numbers: { damage: 45, within: 1.2 } },
    {
      numbers: { damage: 80, within: 1.6, perSecond: 0.42, range: 4.5 },
      special: 'Throws dinos back along the road',
    },
  ],
  net: [
    { numbers: { within: 1.5, perSecond: 0.55 } },
    { numbers: { throwers: 2, damage: 30, perSecond: 0.6 }, special: 'Aims at two places at once' },
  ],
  hornets: [
    { numbers: { damage: 10, lasting: 28, within: 1.2 }, special: 'Hornets stay for 3 s' },
    {
      numbers: { damage: 15, lasting: 40, within: 1.3 },
      special: 'Hornets stay for 4 s and chase dinos',
    },
  ],
  deep: [
    { numbers: { slow: 50, range: 2.4 }, special: 'Tar sticks for 1 s after they leave' },
    { numbers: { slow: 55, range: 2.7 }, special: 'Every 4 s, holds all dinos for 1 s' },
  ],
  lava: [
    { numbers: { lasting: 8 }, special: 'Burns through armor' },
    { numbers: { lasting: 16, range: 2.4 } },
  ],
  brew: [
    { numbers: {}, special: 'Dinos in range have half their armor' },
    { numbers: { range: 2.3 }, special: 'No armor, and 25% more harm from all towers' },
  ],
};
/** The dinos each branch is best against, from the fights of the other page. */
export const goodAgainst: Record<string, readonly Dino[]> = {
  harpoon: ['triceratops'],
  party: ['raptor', 'compy'],
  poison: ['raptor', 'triceratops'],
  boulder: ['triceratops'],
  net: ['compy'],
  hornets: ['raptor'],
  deep: ['raptor'],
  lava: ['compy'],
  brew: ['triceratops'],
};

/** What a tower is now. `level` counts from 1. */
export interface Build {
  readonly tower: Tower;
  readonly branch: Branch | null;
  readonly level: number;
}
/** An upgrade that can be bought now or later. */
export interface Offer {
  readonly branch: Branch;
  readonly step: 0 | 1;
  readonly level: Level;
}

export const freshBuild = (def: TowerDef): Build => ({
  tower: towers.find((each) => each.def.id === def.id) as Tower,
  branch: null,
  level: 1,
});

/** What can be bought next: a choice of branches, then the last step of the chosen one, then nothing. */
export function offersFor({ tower, branch, level }: Build): readonly Offer[] {
  if (!branch)
    return tower.branches.map((each) => ({ branch: each, step: 0, level: each.levels[0] }));
  return level === 2 ? [{ branch, step: 1, level: branch.levels[1] }] : [];
}

export const after = ({ tower }: Build, { branch, step }: Offer): Build => ({
  tower,
  branch,
  level: step + 2,
});

export const nameOf = ({ tower, branch, level }: Build): string =>
  branch?.levels[level === 2 ? 0 : 1].name ?? tower.def.name;

export function numbersOf({ tower, branch, level }: Build): Numbers {
  const [first, second] = (branch && facts[branch.id]) ?? [];
  return {
    ...basics[tower.def.id],
    ...(level > 1 ? first?.numbers : {}),
    ...(level > 2 ? second?.numbers : {}),
  };
}

/** What is special about this level and the ones before it. */
export function specialsOf({ branch, level }: Build): readonly string[] {
  const both = branch ? (facts[branch.id] ?? []) : [];
  return both.slice(0, level - 1).flatMap(({ special }) => special ?? []);
}

/** A stand-in for the rules to come: the upgraded tower as one of today's kinds, with everything it cost. */
export function rulesFor(build: Build): TowerDef {
  const { def } = build.tower;
  const n = numbersOf(build);
  const paid = (build.branch?.levels ?? []).slice(0, build.level - 1);
  const perSecond = (n.perSecond ?? 0) * (n.throwers ?? 1);
  // Lasting harm counts as if each shot did two seconds of it.
  const damage = Math.round((n.damage ?? 0) + 2 * (n.lasting ?? 0));
  let attack: Attack = def.attack;
  if (attack.kind === 'slow') attack = { ...attack, slowPercent: n.slow ?? attack.slowPercent };
  else if (attack.kind === 'lobbed')
    attack = { ...attack, damage, shotsPerSecond: perSecond, splashRadius: n.within ?? 1 };
  else attack = { ...attack, damage, shotsPerSecond: perSecond };
  return {
    ...def,
    name: nameOf(build),
    cost: paid.reduce((sum, { cost }) => sum + cost, def.cost),
    range: n.range ?? def.range,
    attack,
  };
}
