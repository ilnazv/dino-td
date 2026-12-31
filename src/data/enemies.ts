import type { EnemyDef } from '../sim/types';
import { rubble } from './obstacles';

/** Swarm: arrives in tight groups. */
export const compy: EnemyDef = {
  id: 'compy',
  name: 'Compy',
  speed: 2.6,
  health: 20,
  armor: 0,
  reward: 1,
  livesLost: 1,
};

/** Fast: slips past slow weapons. */
export const raptor: EnemyDef = {
  id: 'raptor',
  name: 'Raptor',
  speed: 3,
  health: 50,
  armor: 2,
  reward: 1,
  livesLost: 1,
};

/** Tank: slow and armored, and costly to let through. */
export const triceratops: EnemyDef = {
  id: 'triceratops',
  name: 'Triceratops',
  speed: 1,
  health: 600,
  armor: 8,
  reward: 2,
  livesLost: 3,
};

/** Hot-headed: runs when it is hit, even through tar. Its thick skull stops light hits, but not poison. */
export const pachycephalosaurus = {
  id: 'pachycephalosaurus',
  name: 'Pachycephalosaurus',
  description: 'Charges when it is first hit, and tar does not slow that',
  speed: 1.6,
  health: 110,
  armor: 10,
  reward: 1,
  livesLost: 1,
  charge: { fasterPercent: 100, seconds: 2 },
} satisfies EnemyDef;

/** Easy to hurt, but it drives the others on, so it should go first. */
export const parasaurolophus = {
  id: 'parasaurolophus',
  name: 'Parasaurolophus',
  description: 'Honks, and those near it hurry, also through tar',
  speed: 1.6,
  health: 160,
  armor: 0,
  reward: 1,
  livesLost: 1,
  honk: { everySeconds: 5, standsSeconds: 1.2, radius: 3, fasterPercent: 80, seconds: 2 },
} satisfies EnemyDef;

/** Wastes strong hits on its plates. Many quick ones or lava get through. */
export const stegosaurus = {
  id: 'stegosaurus',
  name: 'Stegosaurus',
  description: 'Each of its 6 plates blocks one hit',
  speed: 1.1,
  health: 500,
  armor: 0,
  reward: 1,
  livesLost: 2,
  plates: 6,
} satisfies EnemyDef;

/** Out of reach at every ford, and clean of tar and poison behind it. So it has to go down on a dry road. */
export const baryonyx = {
  id: 'baryonyx',
  name: 'Baryonyx',
  description: 'Dives at every ford. Nothing reaches it under water',
  speed: 1.5,
  health: 320,
  armor: 4,
  reward: 1,
  livesLost: 2,
  dives: true,
} satisfies EnemyDef;

/** Swarm of the river: takes the short way, past everything that stands by the road. */
export const halszkaraptor = {
  id: 'halszkaraptor',
  name: 'Halszkaraptor',
  description: 'Leaves the road to swim along the river',
  speed: 2.4,
  health: 24,
  armor: 0,
  reward: 1,
  livesLost: 1,
  swims: true,
} satisfies EnemyDef;

/** Blinds towers, so that others get past them. */
export const dilophosaurus = {
  id: 'dilophosaurus',
  name: 'Dilophosaurus',
  description: 'Spits mud at the nearest tower, which then sees half as far for a while',
  speed: 1.3,
  health: 150,
  armor: 1,
  reward: 1,
  livesLost: 1,
  spit: { everySeconds: 6, aimsSeconds: 0.8, reach: 2.8, rangePercent: 50, seconds: 4 },
} satisfies EnemyDef;

/** Swarm of the highlands: gets past towers below ground. */
export const oryctodromeus = {
  id: 'oryctodromeus',
  name: 'Oryctodromeus',
  description: 'Digs in at soft ground, out of reach. A stone brings its tunnel down',
  speed: 2.2,
  health: 26,
  armor: 0,
  reward: 1,
  livesLost: 1,
  digs: { stunnedSeconds: 1.2 },
} satisfies EnemyDef;

/** Stops towers one after the other, so a cheap one close to the road is a bait. */
export const ankylosaurus = {
  id: 'ankylosaurus',
  name: 'Ankylosaurus',
  description:
    'Stops beside the nearest tower and hits it with its tail. The tower then stands still for a while',
  speed: 0.9,
  health: 650,
  armor: 9,
  reward: 2,
  livesLost: 3,
  club: {
    everySeconds: 6,
    standsSeconds: 1.4,
    hitsAfterSeconds: 0.7,
    reach: 2.1,
    stopsSeconds: 4,
  },
} satisfies EnemyDef;

/** Flies over tar, lava and the bends of the road, and brings a digger behind them. */
export const pteranodon = {
  id: 'pteranodon',
  name: 'Pteranodon',
  description: 'Flies, so only spears, harpoons and frogs hit it. Brings an Oryctodromeus',
  speed: 1.7,
  health: 130,
  armor: 0,
  reward: 1,
  livesLost: 1,
  flies: true,
  carries: { enemy: oryctodromeus, fallSeconds: 0.45 },
} satisfies EnemyDef;

/** Costs money for every tower that it gets past, so it has to go down while it is still on the map. */
export const troodon = {
  id: 'troodon',
  name: 'Troodon',
  description: 'Steals 2 money at every tower next to its way. Defeat it, and all of it comes back',
  speed: 1.9,
  health: 130,
  armor: 1,
  reward: 1,
  livesLost: 1,
  steals: { money: 2, reach: 1.5 },
} satisfies EnemyDef;

/** Easy to hurt at first. Bones that lie on the road behind the others turn it into a problem. */
export const coelophysis = {
  id: 'coelophysis',
  name: 'Coelophysis',
  description: 'Eats the bones of dinos that fell, and gets bigger and tougher with every meal',
  speed: 2.2,
  health: 45,
  armor: 0,
  reward: 1,
  livesLost: 1,
  scavenges: {
    reach: 0.4,
    eatsSeconds: 0.8,
    healthMore: 60,
    biggerPercent: 15,
    most: 4,
    bareAfterSeconds: 1,
    lastSeconds: 8,
  },
} satisfies EnemyDef;

/** Freezes towers, unless they defeat it while it still breathes in. */
export const cryolophosaurus = {
  id: 'cryolophosaurus',
  name: 'Cryolophosaurus',
  description:
    'Breathes in and covers the nearest tower in ice, until that melts or you click it to pieces',
  speed: 1.4,
  health: 170,
  armor: 2,
  reward: 2,
  livesLost: 1,
  freezes: { reach: 2.6, everySeconds: 7, aimsSeconds: 1.2, seconds: 5 },
} satisfies EnemyDef;

/** Small, and hard to harm in a crowd until a stone drives it apart. */
export const sinosauropteryx = {
  id: 'sinosauropteryx',
  name: 'Sinosauropteryx',
  description: 'Three or more press into a ball that only stones harm fully, and break up',
  speed: 1.9,
  health: 80,
  armor: 0,
  reward: 1,
  livesLost: 1,
  huddles: { radius: 0.8, least: 3, lessHarmPercent: 50, scatteredSeconds: 3 },
} satisfies EnemyDef;

/** Bodyguard: spears cannot reach those beside it, but stones come down behind its shield. */
export const pachyrhinosaurus = {
  id: 'pachyrhinosaurus',
  name: 'Pachyrhinosaurus',
  description: 'Its shield catches spears and harpoons meant for dinos beside it, but not stones',
  speed: 1,
  health: 480,
  armor: 6,
  reward: 2,
  livesLost: 2,
  guards: 1.2,
} satisfies EnemyDef;

/** Wins against any number of spears and stones alone: something has to stick to it first. */
export const leaellynasaura = {
  id: 'leaellynasaura',
  name: 'Leaellynasaura',
  description:
    'Hard to see, so towers cannot aim at it until tar, lava, brew or poison is on it. Stones that hit it by chance harm it',
  speed: 2.1,
  health: 60,
  armor: 0,
  reward: 1,
  livesLost: 1,
  hides: true,
} satisfies EnemyDef;

/** Heals those around it, so it should go first. Lava does it good. */
export const dimetrodon = {
  id: 'dimetrodon',
  name: 'Dimetrodon',
  description: 'Its warmth heals the dinos near it. Lava does not burn it, but heals it',
  speed: 1.1,
  health: 380,
  armor: 2,
  reward: 1,
  livesLost: 2,
  warms: { radius: 1.8, healthPerSecond: 12 },
} satisfies EnemyDef;

/** Bursts where it is defeated, so it matters where that is: near a tower, or among others. */
export const kentrosaurus = {
  id: 'kentrosaurus',
  name: 'Kentrosaurus',
  description: 'Bursts where it falls: towers close by stop for a while, and dinos are hurt',
  speed: 1.15,
  health: 260,
  armor: 3,
  reward: 1,
  livesLost: 2,
  bursts: { radius: 1.7, damage: 90, stopsSeconds: 4 },
} satisfies EnemyDef;

/** The boss of the jungle: slow, and very hard to bring down. */
export const broodMother = {
  id: 'broodMother',
  name: 'Brood Mother',
  description:
    'Lays piles of eggs. Smash them with stones, hornets or lava, or she screams when they hatch, and dinos near her hurry. Tar slows her half as much, and nothing holds her or throws her back',
  speed: 0.5,
  health: 5000,
  armor: 7,
  reward: 0,
  livesLost: 10,
  boss: { slowedPercent: 50 },
  lays: {
    firstAfterSeconds: 5,
    everySeconds: 15,
    standsSeconds: 2.5,
    behind: 1.9,
    stopsBefore: 8,
    pileHealth: 300,
    hatchSeconds: 5,
    youngEverySeconds: 0.07,
    scream: { standsSeconds: 1.5, radius: 4, fasterPercent: 60, seconds: 4 },
    broods: [
      [{ enemy: compy, count: 10 }],
      [{ enemy: compy, count: 20 }],
      [{ enemy: raptor, count: 5 }],
      [
        { enemy: raptor, count: 5 },
        { enemy: compy, count: 10 },
      ],
      [
        { enemy: raptor, count: 10 },
        { enemy: compy, count: 20 },
      ],
    ],
  },
} satisfies EnemyDef;

/** The boss of the river: the banks are no place for towers while he is there. */
export const oldSailjaw = {
  id: 'oldSailjaw',
  name: 'Old Sailjaw',
  description:
    'Roars, and the river comes over its banks. Towers in the water stop. Dives at every ford, where nothing reaches him. Tar slows him half as much, and nothing holds him or throws him back',
  speed: 0.55,
  health: 6000,
  armor: 5,
  reward: 0,
  livesLost: 10,
  dives: true,
  boss: { slowedPercent: 50 },
  floods: { firstAfterSeconds: 9, everySeconds: 20, standsSeconds: 1.6, seconds: 8 },
} satisfies EnemyDef;

/** The boss of the highlands, as old as the cliffs. Not balanced yet. */
export const thunderfoot = {
  id: 'thunderfoot',
  name: 'Thunderfoot',
  description:
    'Lifts a foot and stamps, which stops the towers in its shadow. Each fifth of his health that he loses drops a slab of cliff, which blocks a tile. Tar slows him half as much, and nothing holds him or throws him back',
  speed: 0.4,
  health: 8000,
  armor: 6,
  reward: 0,
  livesLost: 10,
  boss: { slowedPercent: 50 },
  sheds: { slabs: 5, leaves: rubble },
  stomps: {
    firstAfterSeconds: 6,
    everySeconds: 9,
    raisesSeconds: 1.5,
    radius: 2.5,
    stopsSeconds: 2,
  },
} satisfies EnemyDef;

/** The boss of the Ashlands. His numbers are only a first guess. */
export const tyrantKing = {
  id: 'tyrantKing',
  name: 'Tyrant King',
  description:
    'Turns to the side of the road with more people who throw, and roars. Their towers stop for a while, but catapults and pots go on. Eats a smaller dino near him now and then, and gets health back. Tar slows him half as much, and nothing holds him or throws him back',
  speed: 0.55,
  health: 7000,
  armor: 6,
  reward: 0,
  livesLost: 10,
  boss: { slowedPercent: 50 },
  terrifies: {
    firstAfterSeconds: 7,
    everySeconds: 14,
    standsSeconds: 2.8,
    warnsSeconds: 1.5,
    radius: 3.4,
    spreadDegrees: 150,
    stopsSeconds: 5,
  },
  devours: {
    firstAfterSeconds: 12,
    everySeconds: 14,
    reach: 2,
    standsSeconds: 2,
    bitesAfterSeconds: 0.6,
    healsTimes: 2,
  },
} satisfies EnemyDef;

/** The boss of the pass: towers belong at a fire while it is there. Not balanced yet. */
export const winterclaw = {
  id: 'winterclaw',
  name: 'Winterclaw',
  description:
    'Raises blizzards, in which towers in the cold see half as far. A fire helps. Between them its claws send spikes of ice to the two nearest towers. Tar slows it half as much, and nothing holds it or throws it back',
  speed: 0.5,
  health: 7000,
  armor: 6,
  reward: 0,
  livesLost: 10,
  boss: { slowedPercent: 50 },
  blizzard: {
    firstAfterSeconds: 9,
    everySeconds: 20,
    standsSeconds: 1.6,
    seconds: 7,
    rangePercent: 50,
  },
  claws: {
    afterSeconds: 10,
    standsSeconds: 1.6,
    strikesAfterSeconds: 0.7,
    reach: 6,
    towers: 2,
    tilesPerSecond: 3.5,
    seconds: 5,
  },
} satisfies EnemyDef;

/** The boss of the Hollow. An escape costs every starting life at the Roost. */
export const nightwing = {
  id: 'nightwing',
  name: 'Nightwing',
  description:
    'Flies over a loop of the road to the shining ring. Only spears, harpoons and frogs hit it in the air. One wingbeat puts out all lights but fire. Its wings give it away even in the dark',
  speed: 0.55,
  takesWing: 1.65,
  wingbeat: { firstSeconds: 3, lastSeconds: 8 },
  shines: true,
  health: 2500,
  armor: 6,
  reward: 0,
  livesLost: 20,
  boss: { slowedPercent: 50 },
} satisfies EnemyDef;

/** Every kind of dino. */
export const enemies: readonly EnemyDef[] = [
  compy,
  raptor,
  triceratops,
  pachycephalosaurus,
  parasaurolophus,
  stegosaurus,
  baryonyx,
  halszkaraptor,
  dilophosaurus,
  oryctodromeus,
  ankylosaurus,
  pteranodon,
  troodon,
  coelophysis,
  cryolophosaurus,
  sinosauropteryx,
  pachyrhinosaurus,
  leaellynasaura,
  dimetrodon,
  kentrosaurus,
  broodMother,
  oldSailjaw,
  thunderfoot,
  tyrantKing,
  winterclaw,
  nightwing,
];
