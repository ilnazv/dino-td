import type { EffectName } from '../audio/effects';
import type { GameEvent } from '../sim/events';

/** The last calls of each dino: compys caw, raptors screech and triceratops grunt. */
const defeats: Readonly<Record<string, EffectName>> = {
  compy: 'compyDefeat',
  raptor: 'raptorDefeat',
  triceratops: 'triceratopsDefeat',
  pachycephalosaurus: 'pachycephalosaurusDefeat',
  parasaurolophus: 'parasaurolophusDefeat',
  stegosaurus: 'stegosaurusDefeat',
  baryonyx: 'baryonyxDefeat',
  halszkaraptor: 'halszkaraptorDefeat',
  dilophosaurus: 'dilophosaurusDefeat',
  oryctodromeus: 'oryctodromeusDefeat',
  ankylosaurus: 'ankylosaurusDefeat',
  pteranodon: 'pteranodonDefeat',
  troodon: 'troodonDefeat',
  coelophysis: 'coelophysisDefeat',
  cryolophosaurus: 'cryolophosaurusDefeat',
  sinosauropteryx: 'sinosauropteryxDefeat',
  pachyrhinosaurus: 'pachyrhinosaurusDefeat',
  leaellynasaura: 'leaellynasauraDefeat',
  dimetrodon: 'dimetrodonDefeat',
  kentrosaurus: 'kentrosaurusDefeat',
  broodMother: 'broodMotherDefeat',
  oldSailjaw: 'sailjawDefeat',
  thunderfoot: 'thunderfootDefeat',
  tyrantKing: 'tyrantDefeat',
  winterclaw: 'winterclawDefeat',
  nightwing: 'nightwingDefeat',
};

/** What bosses sound like as they come onto the map. */
const arrivals: Readonly<Record<string, EffectName>> = {
  broodMother: 'broodMotherArrives',
  oldSailjaw: 'sailjawArrives',
  thunderfoot: 'thunderfootArrives',
  winterclaw: 'winterclawArrives',
  nightwing: 'nightwingArrives',
  tyrantKing: 'tyrantBreath',
};

/** What an event sounds like, or null if it makes no sound. */
export function cueOf(event: GameEvent): EffectName | null {
  switch (event.type) {
    case 'shotFired':
      // The stamp of a tar idol is heard when its tar arrives.
      if (event.shot.holds) return null;
      return event.shot.splashRadius === null ? 'throwSpear' : 'throwStone';
    case 'shotLanded':
      if (event.shot.holds) return 'stamp';
      return event.shot.splashRadius === null ? null : 'crash';
    case 'dinoHit':
      // The crash of a stone is enough, however many it hits.
      return event.tower.def.attack.kind === 'direct' ? 'hit' : null;
    case 'dinoDefeated':
      return defeats[event.enemy.def.id] ?? null;
    case 'dinoBurst':
      return 'burst';
    case 'dinoCharged':
      return 'charge';
    case 'dinoHonked':
      return 'honk';
    case 'mudSpat':
      return 'spit';
    case 'towerClubbed':
      return 'club';
    case 'dinoDug':
      return 'dig';
    case 'tunnelFell':
      return 'tunnelFalls';
    case 'loadDropped':
      return 'drop';
    case 'stomped':
      return 'stomp';
    case 'slabFell':
      return 'slab';
    case 'moneyStolen':
      return 'steal';
    case 'lootDropped':
      return 'loot';
    case 'mealStarted':
      return 'feed';
    case 'huddleBroken':
      return 'scatter';
    case 'towerFrozen':
      return 'freeze';
    case 'iceChipped':
      return 'chipIce';
    case 'plateLost':
      return 'plate';
    case 'bossArrived':
      return arrivals[event.enemy.def.id] ?? null;
    case 'floodRoared':
      return 'sailjawRoars';
    case 'blizzardRaised':
      return 'blizzard';
    case 'spikesSent':
      return 'iceClaws';
    case 'geyserBlew':
      return 'geyser';
    case 'breathTaken':
      return 'tyrantBreath';
    case 'terrorRoared':
      return 'tyrantRoars';
    case 'dinoDevoured':
      return 'tyrantEats';
    case 'layingStarted':
      return 'layEggs';
    case 'eggsHatched':
      return 'hatch';
    case 'motherScreamed':
      return 'broodMotherScreams';
    case 'eggsSmashed':
      return 'crash';
    case 'dinoEscaped':
      return 'lifeLost';
    case 'towerBuilt':
      return 'build';
    case 'towerUpgraded':
      return 'upgrade';
    case 'towerSold':
      return 'sell';
    default:
      return null;
  }
}

/** How much the pitch differs from one time to the next, so that many of the same do not sound like a machine. */
export const vary = (random: number): number => 0.92 + 0.16 * random;

/** Which of several versions to play: any but the last one, so that none is heard twice in a row. */
export function nextVersion(count: number, last: number | undefined, random: number): number {
  if (count === 1) return 0;
  if (last === undefined) return Math.floor(random * count);
  return (last + 1 + Math.floor(random * (count - 1))) % count;
}
