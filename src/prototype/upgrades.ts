import { Vector3 } from 'three';
import { catapult, spearThrower, tarSprayer } from '../data/towers';
import { towerLook } from '../render/towers';
import type { TowerDef } from '../sim/types';
import { Battle, type Fighter, type Wave } from './battle';
import { catapultFighters as c } from './catapultUpgrades';
import { spearFighters as s } from './spearUpgrades';
import { tarFighters as t } from './tarUpgrades';

export interface Level {
  readonly name: string;
  readonly cost: number;
  readonly text: string;
  readonly numbers: string;
  readonly create: () => Fighter;
}
export interface Branch {
  readonly id: string;
  readonly name: string;
  readonly fixes: string;
  readonly best: readonly Wave[];
  readonly levels: readonly [Level, Level];
  /** A plain spear thrower stands next to it, to show how it helps others. */
  readonly helped?: boolean;
}
export interface Tower {
  readonly def: TowerDef;
  readonly lane: number;
  readonly numbers: string;
  readonly mix: readonly Wave[];
  readonly branches: readonly Branch[];
}

const compies = (count: number): Wave => ({ dino: 'compy', count, gap: 0.55 });
const raptors = (count: number, gap = 1.3): Wave => ({ dino: 'raptor', count, gap });
const trikes = (count: number, gap = 0.95): Wave => ({ dino: 'triceratops', count, gap });

export const waves: Readonly<Record<string, readonly Wave[] | null>> = {
  'Best match': null,
  Compies: [compies(10)],
  Raptors: [raptors(5)],
  Triceratops: [trikes(3)],
  Mix: [trikes(1), raptors(2), compies(5)],
};

/** The tower as it is today, with its own numbers. */
export function basic(def: TowerDef, at = new Vector3()): Fighter {
  const { attack, range } = def;
  const look = towerLook(def.id);
  const tower = look.create(def);
  tower.model.position.copy(at);
  let cooldown = 0.2;
  let landing: { left: number; land: () => void }[] = [];
  return {
    model: tower.model,
    update(battle: Battle, seconds: number) {
      landing = landing.filter((shot) => {
        shot.left -= seconds;
        if (shot.left <= 0) shot.land();
        return shot.left > 0;
      });
      const from = { x: at.x, y: at.z };
      const foes = battle.inRange(range, from).filter(({ health }) => health > 0);
      const foe = foes[0];
      const heading = foe ? Math.atan2(foe.lane - at.z, foe.x - at.x) : null;
      tower.update(heading, seconds, Boolean(foe));
      if (attack.kind === 'slow') {
        for (const each of foes) each.slow = Math.max(each.slow, attack.slowPercent);
        return;
      }
      cooldown -= seconds;
      if (!foe || heading === null || cooldown > 0) return;
      cooldown = 1 / attack.shotsPerSecond;
      tower.fire(heading);
      const to = foe.at;
      const splashRadius = attack.kind === 'lobbed' ? attack.splashRadius : 0;
      look.launch(battle.effects, {
        from,
        to,
        duration: attack.flightTime,
        splashRadius,
        follow: () => foe.at,
      });
      landing.push({
        left: attack.flightTime,
        land: () =>
          splashRadius
            ? battle.splash(new Vector3(to.x, 0, to.y), splashRadius, attack.damage)
            : battle.hurt(foe, attack.damage),
      });
    },
  };
}

export const createBattle = (
  tower: Tower,
  waves: readonly Wave[],
  fighter: Fighter,
  helped = false,
) =>
  new Battle(
    helped ? [fighter, basic(spearThrower, new Vector3(1.55, 0, -0.1))] : [fighter],
    waves,
    tower.lane,
  );

export const towers: readonly Tower[] = [
  {
    def: spearThrower,
    lane: 1,
    numbers: 'Costs 50 · damage 11 · 2 per second · range 2.5',
    mix: [trikes(1), raptors(3)],
    branches: [
      {
        id: 'harpoon',
        name: 'Harpoons',
        fixes: 'Beats armor. Slow, so swarms run past it.',
        best: [trikes(4)],
        levels: [
          {
            name: 'Harpooner',
            cost: 60,
            text: 'Throws one heavy bone harpoon at a time. It goes straight through armor.',
            numbers: 'damage 30, ignores armor · 1 per second · range 3',
            create: s.harpooner,
          },
          {
            name: 'Bone ballista',
            cost: 120,
            text: 'A crossbow of tusks. Its harpoon flies on and skewers up to three dinos in a line.',
            numbers:
              'damage 70, ignores armor · up to 3 dinos in a line · 0.6 per second · range 3.5',
            create: s.boneBallista,
          },
        ],
      },
      {
        id: 'party',
        name: 'Hunting party',
        fixes: 'Beats raptors and swarms. Still weak against armor.',
        best: [raptors(4), compies(6)],
        levels: [
          {
            name: 'Hunting pair',
            cost: 50,
            text: 'A second hunter joins. Each one picks a different dino.',
            numbers: '2 × damage 11 · 2 per second each · range 2.5',
            create: s.huntingPair,
          },
          {
            name: 'Hunting party',
            cost: 90,
            text: 'The leader climbs into a basket on top, and all three throw a little harder and faster.',
            numbers: '3 × damage 12 · 2.2 per second each · range 2.5',
            create: s.huntingParty,
          },
        ],
      },
      {
        id: 'poison',
        name: 'Poison frogs',
        fixes: 'Wears down anything, armor or not, but takes a while.',
        best: [raptors(3, 1), trikes(2)],
        levels: [
          {
            name: 'Poison spears',
            cost: 60,
            text: 'Dips spears in frog poison, and aims at dinos that are not poisoned yet.',
            numbers: 'damage 8 · 2 per second · poison 12 per second for 3 s, ignores armor',
            create: s.poisonSpears,
          },
          {
            name: 'Frog rider',
            cost: 110,
            text: 'Rides a giant frog. A dino that dies poisoned bursts and poisons those next to it.',
            numbers: 'damage 10 · 2 per second · poison 18 per second for 4 s, spreads 1.2 tiles',
            create: s.frogRider,
          },
        ],
      },
    ],
  },
  {
    def: catapult,
    lane: 1.7,
    numbers: 'Costs 100 · damage 25 within 1 tile · 0.5 per second · range 3.5',
    mix: [trikes(2), compies(6)],
    branches: [
      {
        id: 'boulder',
        name: 'Giant boulders',
        fixes: 'Beats herds of triceratops. Raptors still outrun it.',
        best: [trikes(5, 0.8)],
        levels: [
          {
            name: 'Big boulder',
            cost: 80,
            text: 'A braced frame that kicks like a mule and throws a boulder half as big again.',
            numbers: 'damage 45 within 1.2 tiles · 0.5 per second · range 3.5',
            create: c.bigBoulder,
          },
          {
            name: 'Quake trebuchet',
            cost: 150,
            text: 'Cracks the ground where it lands and throws everyone there back along the road.',
            numbers:
              'damage 80 within 1.6 tiles · throws back 0.6 tiles · 0.42 per second · range 4.5',
            create: c.quakeTrebuchet,
          },
        ],
      },
      {
        id: 'net',
        name: 'Stone rain',
        fixes: 'Beats swarms with a wide spread. Armor takes the edge off it.',
        best: [compies(14)],
        levels: [
          {
            name: 'Net of stones',
            cost: 70,
            text: 'The net opens in the air, and six stones rain over a wide area.',
            numbers: 'damage 25 within 1.5 tiles · 0.55 per second · range 3.5',
            create: c.stoneNet,
          },
          {
            name: 'Twin rockslide',
            cost: 130,
            text: 'Two arms that throw at two places, at the front and further back.',
            numbers: '2 × damage 30 within 1.5 tiles · 0.6 per second each · range 3.5',
            create: c.rockslide,
          },
        ],
      },
      {
        id: 'hornets',
        name: 'Hornets',
        fixes: 'Gets the raptors that outrun stones. Armor stops most stings.',
        best: [raptors(5, 1.1)],
        levels: [
          {
            name: 'Hornet nest',
            cost: 80,
            text: 'The nest breaks open, and its hornets sting whoever runs through them.',
            numbers: 'damage 10 · then stings of 10, 28 damage per second within 1.2 tiles for 3 s',
            create: c.hornetNest,
          },
          {
            name: "Queen's palm",
            cost: 140,
            text: 'A living palm throws bigger nests. The swarm chases the nearest dino.',
            numbers: 'damage 15 · then stings of 10, 40 damage per second within 1.3 tiles for 4 s',
            create: c.queensPalm,
          },
        ],
      },
    ],
  },
  {
    def: tarSprayer,
    lane: 1,
    numbers: 'Costs 75 · slows by 40% · range 2',
    mix: [trikes(1), raptors(3)],
    branches: [
      {
        id: 'deep',
        name: 'Deep tar',
        fixes: 'The strongest slowing, which gives every other tower more time.',
        best: [raptors(5)],
        levels: [
          {
            name: 'Tar pool',
            cost: 50,
            text: 'Sticky puddles well up all around. Tar sticks to dinos for a second after they leave.',
            numbers: 'slows by 50%, and for 1 s after · range 2.4',
            create: t.deepTar,
          },
          {
            name: 'Tar idol',
            cost: 100,
            text: 'A carved stump that stamps every few seconds. A wave rolls out, and tar grabs the feet of all dinos in reach.',
            numbers: 'slows by 55% · every 4 s holds all for 1 s · range 2.7',
            create: t.tarIdol,
          },
        ],
      },
      {
        id: 'lava',
        name: 'Lava',
        fixes: 'Tar that does harm. Burns whole swarms, armor or not.',
        best: [compies(12)],
        levels: [
          {
            name: 'Boiling lava',
            cost: 70,
            text: 'Lava instead of tar. It still slows dinos, and burns them as well.',
            numbers: 'slows by 40% · burns 8 per second, ignores armor · range 2',
            create: t.hotTar,
          },
          {
            name: 'Volcano',
            cost: 130,
            text: 'A small volcano that erupts and leaves glowing puddles all around.',
            numbers: 'slows by 40% · burns 16 per second, ignores armor · range 2.4',
            create: t.volcano,
          },
        ],
      },
      {
        id: 'brew',
        name: "Witch's brew",
        fixes: 'Makes the towers around it stronger. Shown with a spear thrower to help.',
        helped: true,
        best: [trikes(3, 1.1)],
        levels: [
          {
            name: 'Bitter brew',
            cost: 60,
            text: 'A purple brew that cracks armor, so that small hits count again.',
            numbers: 'slows by 40% · dinos in range have half their armor · range 2',
            create: t.witchBrew,
          },
          {
            name: 'Witch doctor',
            cost: 110,
            text: 'A masked shaman dances behind the pot. Armor falls off, and every hit hurts more.',
            numbers: 'slows by 40% · no armor, and 25% more harm from all towers · range 2.3',
            create: t.witchDoctor,
          },
        ],
      },
    ],
  },
];
