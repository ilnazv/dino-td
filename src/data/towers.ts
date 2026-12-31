import type { TowerDef } from '../sim/types';

const boneBallista = {
  id: 'boneBallista',
  name: 'Bone ballista',
  description: 'A crossbow of tusks. Its harpoon flies on and hits up to five dinos in a line.',
  cost: 110,
  range: 3.5,
  attack: {
    kind: 'direct',
    damage: 250,
    shotsPerSecond: 0.5,
    flightTime: 0.2,
    ignoresArmor: true,
    line: { most: 5, length: 6, reach: 0.5 },
  },
} as const satisfies TowerDef;

const harpooner = {
  id: 'harpooner',
  byHand: true,
  name: 'Harpooner',
  description: 'Throws one heavy harpoon at a time, straight through armor.',
  cost: 80,
  range: 3,
  branch: {
    name: 'Harpoons',
    goodAgainst: [
      'triceratops',
      'broodMother',
      'oldSailjaw',
      'tyrantKing',
      'winterclaw',
      'nightwing',
    ],
  },
  attack: {
    kind: 'direct',
    damage: 80,
    shotsPerSecond: 0.7,
    flightTime: 0.2,
    ignoresArmor: true,
  },
  upgrades: [boneBallista],
} as const satisfies TowerDef;

const huntingParty = {
  id: 'huntingParty',
  byHand: true,
  name: 'Hunting party',
  description: 'The leader climbs into a basket on top, and all three throw harder and faster.',
  cost: 35,
  range: 2.5,
  attack: { kind: 'direct', damage: 9, shotsPerSecond: 10, flightTime: 0.15, throwers: 3 },
} as const satisfies TowerDef;

const huntingPair = {
  id: 'huntingPair',
  byHand: true,
  name: 'Hunting pair',
  description:
    'Two hunters throw many light spears. That soon breaks plates, but armor stops them.',
  cost: 30,
  range: 2.5,
  branch: {
    name: 'Hunting party',
    goodAgainst: [
      'raptor',
      'parasaurolophus',
      'stegosaurus',
      'pteranodon',
      'troodon',
      'oldSailjaw',
      'coelophysis',
      'tyrantKing',
      'dimetrodon',
      'kentrosaurus',
      'cryolophosaurus',
      'winterclaw',
    ],
  },
  attack: { kind: 'direct', damage: 9, shotsPerSecond: 7.5, flightTime: 0.15, throwers: 2 },
  upgrades: [huntingParty],
} as const satisfies TowerDef;

const frogRider = {
  id: 'frogRider',
  byHand: true,
  name: 'Frog rider',
  description: 'Rides a giant frog. A dino that dies poisoned bursts and poisons those next to it.',
  cost: 70,
  range: 2.5,
  attack: {
    kind: 'direct',
    damage: 4,
    shotsPerSecond: 2,
    flightTime: 0.16,
    poison: { harmPerSecond: 20, seconds: 10, spreads: 1.2 },
  },
} as const satisfies TowerDef;

const poisonSpears = {
  id: 'poisonSpears',
  byHand: true,
  name: 'Poison spears',
  description: 'Frog poison goes through armor. Aims at dinos that are not poisoned yet.',
  cost: 60,
  range: 2.5,
  branch: {
    name: 'Poison frogs',
    goodAgainst: ['pachycephalosaurus', 'dilophosaurus', 'kentrosaurus'],
  },
  attack: {
    kind: 'direct',
    damage: 3,
    shotsPerSecond: 2,
    flightTime: 0.16,
    poison: { harmPerSecond: 16, seconds: 10 },
  },
  upgrades: [frogRider],
} as const satisfies TowerDef;

export const spearThrower = {
  id: 'spear',
  byHand: true,
  name: 'Spear thrower',
  description: 'Throws fast and never misses. Good against raptors, weak against armor.',
  cost: 25,
  range: 2.5,
  attack: { kind: 'direct', damage: 11, shotsPerSecond: 2, flightTime: 0.15 },
  upgrades: [harpooner, huntingPair, poisonSpears],
} as const satisfies TowerDef;

const quakeTrebuchet = {
  id: 'quakeTrebuchet',
  name: 'Quake trebuchet',
  description: 'The ground cracks where its boulder lands, and dinos are thrown back.',
  cost: 75,
  range: 4.5,
  attack: {
    kind: 'lobbed',
    damage: 180,
    shotsPerSecond: 0.45,
    splashRadius: 1.6,
    flightTime: 1.1,
    throwsBack: 0.6,
  },
} as const satisfies TowerDef;

const bigBoulder = {
  id: 'bigBoulder',
  name: 'Big boulder',
  description:
    'Throws a huge boulder high up. It crushes herds, but fast dinos are gone before it lands.',
  cost: 80,
  range: 3.5,
  branch: {
    name: 'Giant boulders',
    goodAgainst: [
      'triceratops',
      'baryonyx',
      'ankylosaurus',
      'oldSailjaw',
      'thunderfoot',
      'tyrantKing',
      'sinosauropteryx',
      'winterclaw',
    ],
  },
  attack: { kind: 'lobbed', damage: 110, shotsPerSecond: 0.4, splashRadius: 1.4, flightTime: 1.1 },
  upgrades: [quakeTrebuchet],
} as const satisfies TowerDef;

const rockslide = {
  id: 'rockslide',
  name: 'Twin rockslide',
  description: 'Two arms rain small stones on the two biggest crowds.',
  cost: 55,
  range: 3.5,
  attack: {
    kind: 'lobbed',
    damage: 10,
    shotsPerSecond: 2.75,
    splashRadius: 2.2,
    atCrowds: true,
    flightTime: 0.5,
    throwers: 2,
  },
} as const satisfies TowerDef;

const stoneNet = {
  id: 'stoneNet',
  name: 'Net of stones',
  description:
    'Small stones rain on the biggest crowd in range. Enough for light dinos, but armor stops them.',
  cost: 50,
  range: 3.5,
  branch: {
    name: 'Stone rain',
    goodAgainst: [
      'compy',
      'raptor',
      'parasaurolophus',
      'stegosaurus',
      'halszkaraptor',
      'oryctodromeus',
      'coelophysis',
      'leaellynasaura',
      'dimetrodon',
      'sinosauropteryx',
    ],
  },
  attack: {
    kind: 'lobbed',
    damage: 10,
    shotsPerSecond: 2.75,
    splashRadius: 2,
    atCrowds: true,
    flightTime: 0.5,
  },
  upgrades: [rockslide],
} as const satisfies TowerDef;

const queensPalm = {
  id: 'queensPalm',
  name: "Queen's palm",
  description: 'A living palm throws bigger nests. The swarm chases the nearest dino.',
  cost: 60,
  range: 3.5,
  attack: {
    kind: 'lobbed',
    damage: 4,
    shotsPerSecond: 0.4,
    splashRadius: 1,
    flightTime: 0.5,
    swarm: { sting: 10, harmPerSecond: 170, radius: 2, seconds: 4, chases: 2.6 },
  },
} as const satisfies TowerDef;

const hornetNest = {
  id: 'hornetNest',
  name: 'Hornet nest',
  description:
    'Stings all who run through, but armor helps. A stung Parasaurolophus does not honk.',
  cost: 60,
  range: 3.5,
  branch: {
    name: 'Hornets',
    goodAgainst: [
      'compy',
      'raptor',
      'parasaurolophus',
      'stegosaurus',
      'baryonyx',
      'halszkaraptor',
      'dilophosaurus',
      'troodon',
      'coelophysis',
      'pachyrhinosaurus',
      'dimetrodon',
      'kentrosaurus',
      'cryolophosaurus',
      'sinosauropteryx',
    ],
  },
  attack: {
    kind: 'lobbed',
    damage: 3,
    shotsPerSecond: 0.4,
    splashRadius: 1,
    flightTime: 0.5,
    swarm: { sting: 13, harmPerSecond: 80, radius: 1.8, seconds: 4 },
  },
  upgrades: [queensPalm],
} as const satisfies TowerDef;

export const catapult = {
  id: 'catapult',
  name: 'Catapult',
  description: 'Its stones hit whole groups, even armored ones, but fast dinos outrun them.',
  cost: 40,
  range: 3.5,
  attack: { kind: 'lobbed', damage: 25, shotsPerSecond: 0.5, splashRadius: 1, flightTime: 0.5 },
  upgrades: [bigBoulder, stoneNet, hornetNest],
} as const satisfies TowerDef;

const tarIdol = {
  id: 'tarIdol',
  name: 'Tar idol',
  description: 'Stamps, and a wave of tar holds on to all dinos around it for a moment.',
  cost: 30,
  range: 2.4,
  attack: {
    kind: 'slow',
    slowPercent: 40,
    fastest: 0.6,
    lingers: 1,
    holds: { seconds: 0.7, everySeconds: 4, delay: 0.8 },
  },
} as const satisfies TowerDef;

const tarPool = {
  id: 'tarPool',
  name: 'Tar pool',
  description:
    'Deep puddles in which nobody can run, except a dino that charges. Slow ones do not mind.',
  cost: 35,
  range: 2.2,
  branch: { name: 'Deep tar', goodAgainst: ['compy', 'raptor'] },
  attack: { kind: 'slow', slowPercent: 40, fastest: 0.9, lingers: 1 },
  upgrades: [tarIdol],
} as const satisfies TowerDef;

const volcano = {
  id: 'volcano',
  name: 'Volcano',
  description:
    'Lava wells up all around it, and burns through armor and plates. A crowd makes it far hotter.',
  cost: 95,
  range: 2.4,
  attack: { kind: 'slow', slowPercent: 40, burns: 3, burnsMore: 3.6 },
} as const satisfies TowerDef;

const boilingLava = {
  id: 'boilingLava',
  name: 'Boiling lava',
  description:
    'Burns all in range, through armor and plates. The more dinos are in it, the hotter it gets.',
  cost: 45,
  range: 2,
  branch: {
    name: 'Lava',
    goodAgainst: [
      'compy',
      'raptor',
      'pachycephalosaurus',
      'stegosaurus',
      'baryonyx',
      'halszkaraptor',
      'coelophysis',
      'leaellynasaura',
    ],
  },
  attack: { kind: 'slow', slowPercent: 40, burns: 1, burnsMore: 2 },
  upgrades: [volcano],
} as const satisfies TowerDef;

const witchDoctor = {
  id: 'witchDoctor',
  name: 'Witch doctor',
  description: 'Dances, and all towers do more than twice the harm to dinos in the brew.',
  cost: 70,
  range: 2.4,
  attack: { kind: 'slow', slowPercent: 40, brew: { armorPercent: 100, harmPercent: 170 } },
} as const satisfies TowerDef;

const bitterBrew = {
  id: 'bitterBrew',
  name: 'Bitter brew',
  description: 'Slows like tar and makes armor fall off, so other towers do more to triceratops.',
  cost: 50,
  range: 2,
  branch: {
    name: "Witch's brew",
    goodAgainst: [
      'triceratops',
      'broodMother',
      'oldSailjaw',
      'tyrantKing',
      'pachyrhinosaurus',
      'winterclaw',
    ],
  },
  attack: { kind: 'slow', slowPercent: 40, brew: { armorPercent: 100, harmPercent: 60 } },
  upgrades: [witchDoctor],
} as const satisfies TowerDef;

export const tarSprayer = {
  id: 'tar',
  name: 'Tar sprayer',
  description: 'Does no harm, but slows every dino in range, so other towers hit more often.',
  cost: 35,
  range: 2,
  attack: { kind: 'slow', slowPercent: 40 },
  upgrades: [tarPool, boilingLava, bitterBrew],
} as const satisfies TowerDef;

/** Every tower that can be built. Each level lists the ones it offers, and each tower its upgrades. */
export const towers: readonly TowerDef[] = [spearThrower, catapult, tarSprayer];
