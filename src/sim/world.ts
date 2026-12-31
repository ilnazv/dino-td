import { dropLoads, isInAir } from './air';
import { type Blackout, beatWings } from './blackout';
import { raiseBlizzards, type Storm } from './blizzard';
import { type Bones, eatBones } from './bones';
import { burstFallen, type Glow } from './burst';
import { dragClaws, type Spikes } from './claws';
import { swingClubs } from './club';
import { warmthAt } from './cold';
import {
  ageShots,
  brewEnemies,
  burnEnemies,
  fireTowers,
  isOnMap,
  moveSwarms,
  sufferPoison,
} from './combat';
import { caughtPrey, devourOthers } from './devour';
import { digTunnels, isBelow } from './dig';
import { hatchEggs, layEggs } from './eggs';
import { isOnOpenBed, roadTiles, takeSideTracks } from './eruptions';
import type { GameEvent } from './events';
import { inWater, moveWater, roarFloods } from './flood';
import { freezeTowers } from './freeze';
import { blowGeysers } from './geysers';
import { honkEnemies } from './honk';
import { huddleEnemies } from './huddle';
import { iceAt, iceUnder } from './ice';
import { hasLight } from './light';
import { spitMud } from './mud';
import { type Awake, sleepMushrooms, wakeMushroom } from './mushrooms';
import { obstacleAt, wavesToClear } from './obstacles';
import { lengthOf, pathLength, tileKey } from './path';
import { nextRandom, type RngState, seedRng } from './rng';
import { gainOf, placeOf } from './shortcut';
import { dropSlabs } from './slabs';
import { dinoStats, towerStats } from './stats';
import { stealMoney } from './stealing';
import { stompEnemies } from './stomp';
import { chipIce, type Stop, wakeTowers, workingTowers } from './stopped';
import { roarAtTowers } from './terror';
import { STEP_SECONDS, toSteps } from './time';
import type {
  Brew,
  EnemyDef,
  Hold,
  LevelDef,
  Line,
  PlacedObstacle,
  Poison,
  SlowAttack,
  Swarm,
  TowerDef,
  Vec2,
} from './types';
import { lockOf } from './unlocks';
import { warmEnemies } from './warmth';
import type { ObstacleView, TowerView, WorldView } from './worldView';

/** Each enemy's speed varies by up to this fraction either way. */
const SPEED_VARIATION = 0.1;
/** Tiles per second that enemies are thrown back. */
const THROWN_SPEED = 4;

export interface Enemy {
  readonly id: number;
  readonly def: EnemyDef;
  /** The number of the wave it belongs to. */
  readonly wave: number;
  /** Tiles per second when nothing slows it. */
  readonly speed: number;
  /** Speed lost to tar in the latest step, in percent. All of it while the dino is held. */
  slowPercent: number;
  health: number;
  /** Health lost so far to harm over time, such as poison, and not to hits. */
  suffered: number;
  poison: ActivePoison | null;
  /** What makes it weaker in the latest step. */
  brew: Brew | null;
  /** Health it lost to lava in the latest step, per second. */
  burning: number;
  /** Health it got from warmth in the latest step, per second. */
  warmed: number;
  /** Tar that sticks to it after it has left. */
  tar: StickingTar | null;
  /** Steps that it is still held in place. */
  held: number;
  /** Steps until it can be held again. */
  holdable: number;
  /** Steps that it still charges, or null if it has not done so yet. */
  charging: number | null;
  /** How many it has left. */
  plates: number;
  /** Steps until it honks, if it is one that does. */
  honkIn: number;
  /** Steps that it still stands and honks. */
  honking: number;
  /** Steps until it may spit or breathe ice again, if it is one that does. */
  spitIn: number;
  /** Steps that it still stands and aims before it does. */
  aiming: number;
  /** Steps until it may swing its club again, if it has one. */
  swingIn: number;
  /** Steps that it still stands and swings. */
  swinging: number;
  /** The id of the tower that it swings at, or did last. */
  clubbed: number | null;
  /** Steps until it may lift a foot again, if it stomps. */
  stompIn: number;
  /** Steps until the foot that it has lifted lands. */
  stomping: number;
  /** Slabs on its back that have not fallen yet. */
  slabs: number;
  /** Tiles along the road that it has to get to before it digs again, since its tunnel was brought down. */
  dugOut: number;
  /** Steps that it still stands still after that. */
  stunned: number;
  /** Steps until it lands, if another dino has just dropped it. */
  falling: number;
  /** Whether it still carries another dino. */
  loaded: boolean;
  /** Money that it carries, if it is one that steals. */
  loot: number;
  /** The ids of the towers where it has stolen. */
  robbed: readonly number[];
  /** Steps that it still stands and eats bones. */
  eating: number;
  /** How many bones it has eaten. */
  meals: number;
  /** Whether it presses together with others in the latest step. */
  huddled: boolean;
  /** Steps that it still runs alone. */
  scattered: number;
  /** Steps until it may raise a blizzard, if it can. */
  blizzardIn: number;
  /** Steps until it may drag its claws through the ground. Null until its next blizzard. */
  clawsIn: number | null;
  /** Steps that it still stands to do so. */
  raking: number;
  /** Steps until it may roar, if it is one that floods the banks or frightens people. */
  roarIn: number;
  /** Steps that it still stands to frighten people, and the direction in which it does or last did, in radians. */
  roaring: number;
  roarsTo: number;
  /** Steps until it may devour another dino, if it is one that does. */
  devourIn: number;
  /** Steps that it still stands to do so. */
  devouring: number;
  /** The id of the dino that it snaps at, or did last. */
  prey: number | null;
  /** Steps until it may lay eggs, if it is one that does. */
  layIn: number;
  /** Steps that it still stands and lays. */
  laying: number;
  /** Piles it has laid. */
  laid: number;
  /** What a honk or a scream near it does to it. */
  hurry: { readonly fasterPercent: number; stepsLeft: number } | null;
  /** Tiles that it is still being thrown back. It does not walk meanwhile. */
  thrownBack: number;
  /** Steps in which no geyser throws it back. */
  firm: number;
  /** Tiles travelled along the path. Below 0 it is still walking towards the start. For one that swims or flies see `wayAt`. */
  distance: number;
  /** `distance` before the latest step, so rendering can blend between steps. */
  previousDistance: number;
  /** The number of the lava bed whose side track it walks, or null while it is on the road. */
  sideTrack: number | null;
}

export interface StickingTar {
  readonly slowPercent: number;
  stepsLeft: number;
}

/** A swarm that is on the map. */
export interface ActiveSwarm {
  readonly id: number;
  readonly swarm: Swarm;
  /** The tower it is from, which may have been sold or upgraded since. */
  readonly tower: Pick<Tower, 'id' | 'def'>;
  /** Its middle. */
  at: Vec2;
  stepsLeft: number;
}

/** Eggs on the path. Only what hits an area harms them. */
export interface EggPile {
  /** The id of the dino that laid it, which may be gone by now. */
  readonly mother: number;
  readonly def: EnemyDef;
  /** The number of the wave that its young belong to. */
  readonly wave: number;
  /** How many that dino had laid before, which tells it from its others and decides who hatches. */
  readonly number: number;
  /** Tiles along the path. */
  readonly distance: number;
  health: number;
  /** Steps until it hatches. */
  hatchIn: number;
}

/** Poison at work in an enemy. */
export interface ActivePoison {
  readonly poison: Poison;
  /** The tower it is from, which may have been sold or upgraded since. */
  readonly tower: Pick<Tower, 'id' | 'def'>;
  stepsLeft: number;
}

export interface Tower {
  readonly id: number;
  /** What it is now, which an upgrade changes. */
  def: TowerDef;
  readonly tile: Vec2;
  /** Money paid for building and upgrading it. */
  spent: number;
  /** Steps in which selling it still pays back everything. */
  fullRefund: number;
  /** Steps until it can attack again. */
  cooldown: number;
  /** Which of its throwers is next, counted from 0. */
  thrower: number;
  /** What shortens its range for a while. */
  mud: { readonly rangePercent: number; stepsLeft: number } | null;
  /** What keeps it from working for a while. The water does too, so ask `isStopped`. */
  stopped: Stop | null;
}

/** A shot in flight, which does its damage when it lands. */
export interface Shot {
  readonly id: number;
  /** What its tower was when it fired, which is still known if that is sold or upgraded. */
  readonly def: TowerDef;
  readonly towerId: number;
  /** Which of the tower's throwers threw it. */
  readonly thrower: number;
  readonly from: Vec2;
  /** Where the target was when the shot was fired. */
  readonly to: Vec2;
  /** The enemy it was aimed at, which may be gone by now. */
  readonly targetId: number;
  /** The damage it does on landing, before armor. */
  readonly damage: number;
  /**
   * Tiles around `to` within which it hits everyone, or null if it hits only its target, wherever
   * that is by then.
   */
  readonly splashRadius: number | null;
  /** The way it flies through its target, or null if it stops there. */
  readonly line: Line | null;
  readonly ignoresArmor: boolean;
  /** Tiles that those it hits are thrown back. */
  readonly throwsBack: number;
  /** What it leaves behind. */
  readonly swarm: Swarm | null;
  /** Holds those it hits, and does nothing else to them. */
  readonly holds: Hold | null;
  readonly poison: Poison | null;
  /** Steps since it was fired. */
  age: number;
  /** Steps it takes to arrive. */
  readonly duration: number;
}

/** An object that still blocks building. */
export interface Obstacle extends PlacedObstacle {
  readonly id: number;
  /** Waves of work until it is cleared. */
  wavesLeft: number;
}

/** The villagers who clear objects, one at a time. */
export interface Crew {
  /** The id of the object they are at. */
  readonly obstacle: number;
  /** The number of the latest wave whose work is already counted, or that began before they were sent. */
  since: number;
}

export interface Spawn {
  readonly def: EnemyDef;
  /** The `waveStep` at which it comes. */
  readonly step: number;
  /** The distance along the path where it hatches, or null if it comes from outside the map. */
  readonly from: number | null;
  /** The number of the wave it belongs to. */
  readonly wave: number;
  /** Steps that it falls first, which is 0 unless another dino drops it. */
  readonly falls: number;
}

/** `ready` means that no dino is left and the next wave has not started. */
export type GameStatus = 'ready' | 'wave' | 'won' | 'lost';

export interface World {
  readonly level: LevelDef;
  readonly pathLength: number;
  /** Keys of the tiles enemies walk on. */
  readonly pathTiles: ReadonlySet<string>;
  readonly rng: RngState;
  status: GameStatus;
  /** Time stands still and the player can do nothing but carry on. */
  paused: boolean;
  money: number;
  lives: number;
  /** Waves started so far, so also the number of the latest wave. */
  wave: number;
  /** Steps until the next wave starts by itself, or null before the first one, after the last one and once the game is over. */
  nextWaveIn: number | null;
  /** What `nextWaveIn` is when the player is offered that wave. */
  nextWaveAfter: number;
  /** Waves that have ended so far, which are those with no dino left. */
  wavesEnded: number;
  /** Steps until the player is offered the wave after the latest one, so that a double click starts only one. */
  startWait: number;
  /** Steps since a wave was last started with no other running. */
  waveStep: number;
  /** Enemies of the running waves still to come, soonest first. */
  spawns: Spawn[];
  enemies: Enemy[];
  nextEnemyId: number;
  towers: Tower[];
  nextTowerId: number;
  shots: Shot[];
  nextShotId: number;
  /** Gone at the end of a wave. */
  swarms: ActiveSwarm[];
  nextSwarmId: number;
  /** The wave goes on until they have hatched or are smashed. */
  piles: EggPile[];
  /** What is left of dinos that fell, for those that eat bones. Gone once no dino is left. */
  bones: Bones[];
  /** Objects that are not cleared yet. */
  obstacles: Obstacle[];
  nextObstacleId: number;
  /** Null while they are in the village. */
  crew: Crew | null;
  /** Tiles that the river covers beyond its banks right now. */
  flood: number;
  /** Steps that a roar still keeps it as high as it gets. */
  floodLeft: number;
  /** Null while there is none. */
  blizzard: Storm | null;
  /** Lights put out by one beat of wings, until the last comes back. */
  blackout: Blackout | null;
  /** Those that run to towers right now. */
  spikes: Spikes[];
  /** Places on a dark map where dinos have burst. */
  glows: Glow[];
  /** Mushrooms that glow on a dark map. */
  awake: Awake[];
}

export type Command =
  | { readonly type: 'startWave' }
  | { readonly type: 'togglePause' }
  | { readonly type: 'buildTower'; readonly tower: string; readonly tile: Vec2 }
  /** `to` is the id of one of its upgrades. */
  | { readonly type: 'upgradeTower'; readonly id: number; readonly to: string }
  | { readonly type: 'sellTower'; readonly id: number }
  /** Breaks some of the ice around the tower with this id. */
  | { readonly type: 'chipIce'; readonly id: number }
  /** Sends the crew to the object with this id, also from another one. */
  | { readonly type: 'sendCrew'; readonly obstacle: number }
  | { readonly type: 'callCrewBack' }
  /** Wakes the mushroom on this tile, one for each wave. */
  | { readonly type: 'wakeMushroom'; readonly tile: Vec2 };

export function createWorld(level: LevelDef, seed: number): World {
  return {
    level,
    pathLength: pathLength(level.map.path),
    pathTiles: roadTiles(level.map),
    rng: seedRng(seed),
    status: 'ready',
    paused: false,
    money: level.startingMoney,
    lives: level.startingLives,
    wave: 0,
    nextWaveIn: null,
    nextWaveAfter: 0,
    wavesEnded: 0,
    startWait: 0,
    waveStep: 0,
    spawns: [],
    enemies: [],
    nextEnemyId: 1,
    towers: [],
    nextTowerId: 1,
    shots: [],
    nextShotId: 1,
    swarms: [],
    nextSwarmId: 1,
    piles: [],
    bones: [],
    obstacles: (level.map.obstacles ?? []).map(({ def, tile }, i) => ({
      id: i + 1,
      def,
      tile,
      wavesLeft: wavesToClear(def),
    })),
    nextObstacleId: (level.map.obstacles ?? []).length + 1,
    crew: null,
    flood: 0,
    floodLeft: 0,
    blizzard: null,
    blackout: null,
    spikes: [],
    glows: [],
    awake: [],
  };
}

/** Whether stepping the world changes anything. */
export function isRunning(world: WorldView): boolean {
  return (world.status === 'wave' || world.nextWaveIn !== null) && !world.paused;
}

/** Whether the game is won or lost. */
export function isOver(world: WorldView): boolean {
  return world.status === 'won' || world.status === 'lost';
}

/** Whether there is a next wave and it can be started, which is also possible while others are running. */
export function canStartWave(world: WorldView): boolean {
  return !isOver(world) && world.wave < world.level.waves.length;
}

/**
 * How much is left of the time until the next wave starts by itself, from 1 down to 0. It stays at 1 before the first
 * wave and until the player is offered the next one. Defeating dinos does not change it.
 */
export function waitShare({ nextWaveIn, nextWaveAfter }: WorldView): number {
  return nextWaveIn === null ? 1 : Math.min(1, nextWaveIn / Math.max(1, nextWaveAfter));
}

/** Money that starting the next wave right now would pay: less the longer the player waits, and none for the first one. */
export function earlyStartBonus(world: WorldView): number {
  if (world.wave === 0 || !canStartWave(world)) return 0;
  const { earlyStartBonus: most, lateStartBonus: least } = world.level;
  return Math.round(least + (most - least) * waitShare(world));
}

/** The tower standing on this tile, if any. */
export function towerAt(world: WorldView, tile: Vec2): TowerView | undefined {
  return world.towers.find((tower) => tower.tile.x === tile.x && tower.tile.y === tile.y);
}

/** Money paid back for selling this tower with its upgrades: all of it just after building, later a share, rounded down. */
export function salePrice(
  level: LevelDef,
  { spent, fullRefund }: Pick<Tower, 'spent' | 'fullRefund'>,
): number {
  if (fullRefund > 0) return spent;
  // Multiplying whole numbers before dividing avoids floating point error.
  return Math.floor((spent * level.refundPercent) / 100);
}

function offeredTower(level: LevelDef, id: string): TowerDef | undefined {
  return level.towers.find((tower) => tower.id === id);
}

/** Whether a tower could stand on this tile: it is on the map, and nothing is there but grass. */
export function isFree(world: WorldView, tile: Vec2): boolean {
  const { width, height } = world.level.map;
  return (
    tile.x >= 0 &&
    tile.y >= 0 &&
    tile.x < width &&
    tile.y < height &&
    !world.pathTiles.has(tileKey(tile)) &&
    !obstacleAt(world, tile) &&
    !hasLight(world.level.map, tile) &&
    !inWater(world, tile) &&
    !iceAt(world.level.map, tile) &&
    !warmthAt(world, tile) &&
    !isOnOpenBed(world, tile) &&
    !towerAt(world, tile)
  );
}

/** Whether the player can build and pay for the tower with this id on this tile right now. */
export function canBuild(world: WorldView, id: string, tile: Vec2): boolean {
  const tower = offeredTower(world.level, id);
  return (
    tower !== undefined &&
    (world.status === 'ready' || world.status === 'wave') &&
    world.money >= towerStats(world, { def: tower, tile }).cost &&
    isFree(world, tile)
  );
}

/** Whether the player can turn this tower into the upgrade with this id right now: it is unlocked and there is money. */
export function canUpgrade(world: WorldView, { def, tile }: TowerView, to: string): boolean {
  const upgrade = def.upgrades?.find(({ id }) => id === to);
  return (
    upgrade !== undefined &&
    !lockOf(world.level, upgrade) &&
    (world.status === 'ready' || world.status === 'wave') &&
    world.money >= towerStats(world, { def: upgrade, tile }).cost
  );
}

/**
 * Carries out a player's request, and is the only way for outside code to make one.
 * Requests that make no sense at the moment are ignored. Returns what happened because of it.
 */
export function applyCommand(world: World, command: Command): readonly GameEvent[] {
  const events: GameEvent[] = [];
  if (world.paused && command.type !== 'togglePause') return events;
  switch (command.type) {
    case 'startWave':
      if (canStartWave(world)) startWave(world, earlyStartBonus(world), events);
      break;
    case 'togglePause':
      if (!isOver(world)) world.paused = !world.paused;
      break;
    case 'buildTower':
      buildTower(world, command.tower, command.tile, events);
      break;
    case 'upgradeTower':
      upgradeTower(world, command.id, command.to, events);
      break;
    case 'sellTower':
      sellTower(world, command.id, events);
      break;
    case 'chipIce':
      if (!isOver(world)) chipIce(world, command.id, events);
      break;
    case 'sendCrew':
      sendCrew(world, command.obstacle);
      break;
    case 'callCrewBack':
      if (world.status === 'ready' || world.status === 'wave') world.crew = null;
      break;
    case 'wakeMushroom':
      wakeMushroom(world, command.tile);
      break;
  }
  return events;
}

/** Advances the world by STEP_SECONDS. Returns what happened, in the order it did. */
export function stepWorld(world: World): readonly GameEvent[] {
  if (!isRunning(world)) return [];
  const events: GameEvent[] = [];
  moveWater(world);
  if (world.startWait > 0) world.startWait--;
  const wasClear = world.status === 'ready';
  if (world.nextWaveIn !== null) {
    world.nextWaveIn--;
    if (world.nextWaveIn <= 0) startWave(world, 0, events);
  }
  if (wasClear) return events;

  spawnDueEnemies(world);
  world.waveStep++;
  for (const tower of world.towers) tower.fullRefund = Math.max(0, tower.fullRefund - 1);
  warmEnemies(world);
  honkEnemies(world, events);
  spitMud(world, events);
  wakeTowers(world);
  swingClubs(world, events);
  stompEnemies(world, events);
  freezeTowers(world, events);
  eatBones(world, events);
  roarFloods(world, events);
  roarAtTowers(world, events);
  devourOthers(world, events);
  raiseBlizzards(world, events);
  dragClaws(world, events);
  hatchEggs(world, events);
  layEggs(world, events);
  blowGeysers(world, events);
  moveEnemies(world, events);
  beatWings(world);
  takeSideTracks(world);
  digTunnels(world, events);
  dropLoads(world, events);
  removeEscaped(world, events);
  // Also those that are defeated in this step.
  const { enemies } = world;
  stealMoney(world, events);
  huddleEnemies(world);
  brewEnemies(world);
  sufferPoison(world, events);
  burnEnemies(world, events);
  moveSwarms(world, events);
  ageShots(world, events);
  burstFallen(world, events);
  fireTowers(world, events);
  dropSlabs(world, enemies, events);
  if (world.lives === 0) {
    world.status = 'lost';
  } else if (world.spawns.length + world.enemies.length + world.piles.length === 0) {
    world.status = world.wave === world.level.waves.length ? 'won' : 'ready';
  }
  if (world.status !== 'wave') {
    world.blackout = null;
    [world.swarms, world.bones, world.blizzard, world.spikes, world.glows] = [[], [], null, [], []];
  }
  if (isOver(world)) world.nextWaveIn = null;
  endWaves(world, events);
  return events;
}

/** Ends each wave whose dinos are all gone, once those before it have ended, and pays for it unless the game is lost. */
function endWaves(world: World, events: GameEvent[]): void {
  const { wavesEnded: before, spawns, enemies, piles } = world;
  const isLost = world.status === 'lost';
  const isLeft = ({ wave }: { readonly wave: number }) => wave === world.wavesEnded + 1;
  while (
    world.wavesEnded < world.wave &&
    (isLost || !(enemies.some(isLeft) || spawns.some(isLeft) || piles.some(isLeft)))
  )
    world.wavesEnded++;
  if (world.wavesEnded === before) return;
  sleepMushrooms(world);
  const paid = isLost ? [] : world.level.waveRewards.slice(before, world.wavesEnded);
  const reward = paid.reduce((sum, each) => sum + each, 0);
  world.money += reward;
  events.push({ type: 'waveEnded', wave: world.wavesEnded, reward });
  if (!isOver(world)) countCrewWork(world, events);
}

/** `bonus` is the money to pay for it. */
function startWave(world: World, bonus: number, events: GameEvent[]): void {
  const wave = world.level.waves[world.wave];
  if (!wave) return;
  world.money += bonus;
  if (world.status === 'ready') {
    world.status = 'wave';
    // Those still flying when the last wave ended have stood still since. They must not land in this one.
    world.shots = [];
    world.waveStep = 0;
  }
  world.wave++;
  const coming = wave.flatMap((group) =>
    Array.from({ length: group.count }, (_, i) => ({
      def: group.enemy,
      step: world.waveStep + toSteps(group.start + i * group.interval),
      from: null,
      wave: world.wave,
      falls: 0,
    })),
  );
  // Joins the dinos of a wave that is still running.
  world.spawns = [...world.spawns, ...coming].sort((a, b) => a.step - b.step);
  world.startWait = toSteps(world.level.startWaitSeconds);
  if (canStartWave(world)) {
    const last = world.spawns.at(-1)?.step ?? world.waveStep;
    // At least one, in which it starts.
    world.nextWaveIn = Math.max(1, last - world.waveStep + toSteps(world.level.waveBreakSeconds));
    world.nextWaveAfter = Math.max(0, world.nextWaveIn - world.startWait);
  } else world.nextWaveIn = null;
  events.push({ type: 'waveStarted', wave: world.wave, bonus });
}

function buildTower(world: World, towerId: string, tile: Vec2, events: GameEvent[]): void {
  const def = offeredTower(world.level, towerId);
  if (!def || !canBuild(world, towerId, tile)) return;
  const { cost } = towerStats(world, { def, tile });
  world.money -= cost;
  const id = world.nextTowerId++;
  const fullRefund = toSteps(world.level.fullRefundSeconds);
  world.towers.push({
    id,
    def,
    tile,
    spent: cost,
    fullRefund,
    cooldown: 0,
    thrower: 0,
    mud: null,
    stopped: null,
  });
  events.push({ type: 'towerBuilt', tower: { id, def } });
}

/** It goes on reloading where it was, so that an upgrade is no free shot. */
function upgradeTower(world: World, id: number, to: string, events: GameEvent[]): void {
  const tower = world.towers.find((built) => built.id === id);
  const def = tower?.def.upgrades?.find((upgrade) => upgrade.id === to);
  if (!tower || !def || !canUpgrade(world, tower, to)) return;
  const { cost } = towerStats(world, { def, tile: tower.tile });
  world.money -= cost;
  tower.spent += cost;
  tower.def = def;
  tower.thrower = 0;
  events.push({ type: 'towerUpgraded', tower: { id, def } });
}

function sellTower(world: World, id: number, events: GameEvent[]): void {
  const tower = world.towers.find((built) => built.id === id);
  if (!tower || world.status === 'won' || world.status === 'lost') return;
  world.money += salePrice(world.level, tower);
  world.towers = world.towers.filter((built) => built !== tower);
  events.push({ type: 'towerSold', tower: { id, def: tower.def } });
}

/** Only waves that start from now on count. Work done on an object stays when the crew leaves it. */
function sendCrew(world: World, id: number): void {
  if (world.status === 'won' || world.status === 'lost' || world.crew?.obstacle === id) return;
  if (world.obstacles.some((obstacle) => obstacle.id === id)) {
    world.crew = { obstacle: id, since: world.wave };
  }
}

/**
 * Waves of work left on an object, counting each running wave by how many of its dinos are gone. It is only for show:
 * the work counts once the wave has ended.
 */
export function workLeft(world: WorldView, { id, wavesLeft }: ObstacleView): number {
  const { crew, level, wave, spawns, enemies } = world;
  if (crew?.obstacle !== id) return wavesLeft;
  let left = wavesLeft;
  for (let running = crew.since + 1; running <= wave; running++) {
    const dinos = level.waves[running - 1]?.reduce((sum, { count }) => sum + count, 0) ?? 0;
    const isOfIt = (dino: { readonly wave: number }) => dino.wave === running;
    const there = spawns.filter(isOfIt).length + enemies.filter(isOfIt).length;
    // Young that hatched come on top.
    left -= Math.max(0, 1 - there / dinos);
  }
  return Math.max(0, left);
}

/** Each wave that started since the crew was sent is one wave of work, once it has ended. */
function countCrewWork(world: World, events: GameEvent[]): void {
  const { crew } = world;
  const obstacle = world.obstacles.find(({ id }) => id === crew?.obstacle);
  if (!crew || !obstacle) return;
  const done = world.wavesEnded - crew.since;
  if (done <= 0) return;
  obstacle.wavesLeft = Math.max(0, obstacle.wavesLeft - done);
  crew.since = world.wavesEnded;
  if (obstacle.wavesLeft > 0) return;
  world.obstacles = world.obstacles.filter((each) => each !== obstacle);
  world.crew = null;
  events.push({ type: 'obstacleCleared', obstacle });
}

function spawnDueEnemies(world: World): void {
  while (world.spawns[0] && world.spawns[0].step <= world.waveStep) {
    const { def, from, wave, falls } = world.spawns[0];
    const distance = from ?? -world.level.approach;
    const stats = dinoStats(world, world.spawns[0]);
    const {
      speed,
      health,
      honk,
      lays,
      floods,
      blizzard,
      terrifies,
      sheds,
      stomps,
      carries,
      devours,
      plates = 0,
    } = stats;
    const roars = floods ?? terrifies;
    world.spawns.shift();
    const variation = 1 + (nextRandom(world.rng) * 2 - 1) * SPEED_VARIATION;
    world.enemies.push({
      id: world.nextEnemyId++,
      def,
      wave,
      speed: speed * variation,
      slowPercent: 0,
      health,
      suffered: 0,
      poison: null,
      brew: null,
      burning: 0,
      warmed: 0,
      tar: null,
      held: 0,
      holdable: 0,
      charging: null,
      plates,
      honkIn: honk ? toSteps(honk.everySeconds) : 0,
      honking: 0,
      spitIn: 0,
      aiming: 0,
      swingIn: 0,
      swinging: 0,
      clubbed: null,
      stompIn: stomps ? toSteps(stomps.firstAfterSeconds) : 0,
      stomping: 0,
      slabs: sheds?.slabs ?? 0,
      dugOut: 0,
      stunned: 0,
      falling: falls,
      loaded: carries !== undefined,
      loot: 0,
      robbed: [],
      eating: 0,
      meals: 0,
      huddled: false,
      scattered: 0,
      blizzardIn: blizzard ? toSteps(blizzard.firstAfterSeconds) : 0,
      clawsIn: null,
      raking: 0,
      roarIn: roars ? toSteps(roars.firstAfterSeconds) : 0,
      roaring: 0,
      roarsTo: 0,
      devourIn: devours ? toSteps(devours.firstAfterSeconds) : 0,
      devouring: 0,
      prey: null,
      layIn: lays ? toSteps(lays.firstAfterSeconds) : 0,
      laying: 0,
      laid: 0,
      hurry: null,
      thrownBack: 0,
      firm: 0,
      distance,
      previousDistance: distance,
      sideTrack: null,
    });
  }
}

function moveEnemies(world: World, events: GameEvent[]): void {
  const slowing = workingTowers(world).flatMap((tower): Slowing[] => {
    const { tile } = tower;
    const { attack, range } = towerStats(world, tower);
    return attack.kind === 'slow' ? [{ tile, range, attack }] : [];
  });
  const caught = caughtPrey(world);
  for (const enemy of world.enemies) {
    enemy.previousDistance = enemy.distance;
    const { boss, takesWing } = dinoStats(world, enemy);
    const slowedPercent = enemy.charging || enemy.hurry ? 0 : (boss?.slowedPercent ?? 100);
    const faster = fasterBy(world, enemy);
    const pace = takesWing && isInAir(world, enemy) ? takesWing : enemy.speed;
    const speed = pace * (1 + faster / 100);
    const slowPercent = (strongestSlow(world, enemy, speed, slowing) * slowedPercent) / 100;
    const wasOnMap = isOnMap(enemy);
    enemy.slowPercent = enemy.held > 0 ? 100 : slowPercent;
    if (enemy.held > 0) enemy.held--;
    if (enemy.holdable > 0) enemy.holdable--;
    const { honking, laying, aiming, swinging, stunned, stomping, roaring, devouring, raking } =
      enemy;
    const isBusy = honking > 0 || laying > 0 || aiming > 0;
    const stands =
      isBusy ||
      swinging > 0 ||
      stunned > 0 ||
      enemy.falling > 0 ||
      stomping > 0 ||
      roaring > 0 ||
      devouring > 0 ||
      raking > 0 ||
      caught.has(enemy.id) ||
      enemy.eating > 0;
    if (enemy.honking > 0) enemy.honking--;
    if (enemy.thrownBack > 0) {
      const back = Math.min(enemy.thrownBack, THROWN_SPEED * STEP_SECONDS);
      enemy.thrownBack -= back;
      enemy.distance -= back;
      continue;
    }
    if (stands) continue;
    const walks = speed * (1 - enemy.slowPercent / 100) * STEP_SECONDS;
    enemy.distance += walks * gainOf(world, enemy);
    if (boss && !wasOnMap && isOnMap(enemy))
      events.push({ type: 'bossArrived', enemy: { id: enemy.id, def: enemy.def } });
  }
}

/** How much faster it is in this step because it charges or hurries, in percent. The two do not add up. */
function fasterBy(world: World, enemy: Enemy): number {
  let faster = 0;
  if (enemy.charging) {
    enemy.charging--;
    faster = dinoStats(world, enemy).charge?.fasterPercent ?? 0;
  }
  if (enemy.hurry) {
    faster = Math.max(faster, enemy.hurry.fasterPercent);
    enemy.hurry.stepsLeft--;
    if (enemy.hurry.stepsLeft === 0) enemy.hurry = null;
  }
  return faster;
}

/** A tower that slows. */
interface Slowing {
  readonly tile: Vec2;
  readonly range: number;
  readonly attack: SlowAttack;
}

/** How much a tower slows a dino that walks at this speed, in percent. */
export function slowOf({ slowPercent, fastest }: SlowAttack, speed: number): number {
  return fastest === undefined || speed <= fastest
    ? slowPercent
    : Math.max(slowPercent, 100 * (1 - fastest / speed));
}

/** For an enemy that walks at this speed. Also covers it in tar that sticks to it, or lets that wear or wash off. */
function strongestSlow(
  world: World,
  enemy: Enemy,
  speed: number,
  slowing: readonly Slowing[],
): number {
  if (isInAir(world, enemy)) {
    // Tar from before takeoff wears off even while it cannot slow the dino.
    if (enemy.tar && --enemy.tar.stepsLeft === 0) enemy.tar = null;
    return 0;
  }
  if (!isOnMap(enemy) || (slowing.length === 0 && !enemy.tar)) return 0;
  const { x, y } = placeOf(world, enemy);
  if (isBelow(world, enemy) || inWater(world, { x, y })) {
    enemy.tar = null;
    return 0;
  }
  let strongest = 0;
  let sticks: StickingTar | null = null;
  for (const { tile, range, attack } of slowing) {
    if (lengthOf(x - tile.x, y - tile.y) > range) continue;
    const { lingers = 0 } = attack;
    const slowPercent = slowOf(attack, speed);
    strongest = Math.max(strongest, slowPercent);
    if (lingers > 0 && slowPercent > (sticks?.slowPercent ?? 0))
      sticks = { slowPercent, stepsLeft: toSteps(lingers) };
  }
  if (sticks && sticks.slowPercent >= (enemy.tar?.slowPercent ?? 0)) {
    enemy.tar = sticks;
  } else if (enemy.tar) {
    strongest = Math.max(strongest, enemy.tar.slowPercent);
    if (--enemy.tar.stepsLeft === 0) enemy.tar = null;
  }
  return (strongest * (iceUnder(world, enemy)?.slowsPercent ?? 100)) / 100;
}

function removeEscaped(world: World, events: GameEvent[]): void {
  const walking: Enemy[] = [];
  for (const enemy of world.enemies) {
    if (enemy.distance < world.pathLength) {
      walking.push(enemy);
      continue;
    }
    const { id, def } = enemy;
    const livesLost = Math.min(world.lives, dinoStats(world, enemy).livesLost);
    world.lives -= livesLost;
    events.push({ type: 'dinoEscaped', enemy: { id, def }, livesLost });
  }
  world.enemies = walking;
}
