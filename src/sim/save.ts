import type { Blackout } from './blackout';
import type { Storm } from './blizzard';
import type { Bones } from './bones';
import type { Glow } from './burst';
import type { Spikes } from './claws';
import { dinosOf } from './eggs';
import { formsOf } from './forms';
import type { Awake } from './mushrooms';
import type { RngState } from './rng';
import type { Stop } from './stopped';
import type { Brew, Hold, LevelDef, Line, Poison, Swarm, Vec2 } from './types';
import {
  type ActiveSwarm,
  type Crew,
  createWorld,
  type EggPile,
  type Enemy,
  type Obstacle,
  type Shot,
  type Spawn,
  type Tower,
  type World,
} from './world';

/**
 * A saved shape, which must have every field of the running one. A field added to the running one is
 * then a type error here until someone decides how to save it.
 */
type Saved<Running, Shape extends Record<keyof Running, unknown>> = Shape;

/** Definitions are saved by their ids. */
type SavedSpawn = Saved<
  Spawn,
  {
    readonly def: string;
    readonly step: number;
    readonly from: number | null;
    readonly wave: number;
    readonly falls: number;
  }
>;

type SavedEnemy = Saved<
  Enemy,
  {
    readonly id: number;
    readonly def: string;
    readonly wave: number;
    readonly speed: number;
    readonly slowPercent: number;
    readonly health: number;
    readonly suffered: number;
    readonly charging: number | null;
    readonly plates: number;
    readonly honkIn: number;
    readonly honking: number;
    readonly spitIn: number;
    readonly aiming: number;
    readonly swingIn: number;
    readonly swinging: number;
    readonly clubbed: number | null;
    readonly stompIn: number;
    readonly stomping: number;
    readonly slabs: number;
    readonly dugOut: number;
    readonly stunned: number;
    readonly falling: number;
    readonly loaded: boolean;
    readonly loot: number;
    readonly robbed: readonly number[];
    readonly eating: number;
    readonly meals: number;
    readonly huddled: boolean;
    readonly scattered: number;
    readonly blizzardIn: number;
    readonly clawsIn: number | null;
    readonly raking: number;
    readonly roarIn: number;
    readonly roaring: number;
    readonly roarsTo: number;
    readonly devourIn: number;
    readonly devouring: number;
    readonly prey: number | null;
    readonly layIn: number;
    readonly laying: number;
    readonly laid: number;
    readonly hurry: { readonly fasterPercent: number; readonly stepsLeft: number } | null;
    readonly thrownBack: number;
    readonly firm: number;
    readonly tar: { readonly slowPercent: number; readonly stepsLeft: number } | null;
    readonly brew: Brew | null;
    readonly burning: number;
    readonly warmed: number;
    readonly held: number;
    readonly holdable: number;
    readonly poison: {
      readonly poison: Poison;
      readonly tower: { readonly id: number; readonly def: string };
      readonly stepsLeft: number;
    } | null;
    readonly distance: number;
    readonly previousDistance: number;
    readonly sideTrack: number | null;
  }
>;

type SavedTower = Saved<
  Tower,
  {
    readonly id: number;
    readonly def: string;
    readonly tile: Vec2;
    readonly spent: number;
    readonly fullRefund: number;
    readonly cooldown: number;
    readonly thrower: number;
    readonly mud: { readonly rangePercent: number; readonly stepsLeft: number } | null;
    readonly stopped: Readonly<Stop> | null;
  }
>;

type SavedShot = Saved<
  Shot,
  {
    readonly id: number;
    readonly def: string;
    readonly towerId: number;
    readonly thrower: number;
    readonly from: Vec2;
    readonly to: Vec2;
    readonly targetId: number;
    readonly damage: number;
    readonly splashRadius: number | null;
    readonly line: Line | null;
    readonly ignoresArmor: boolean;
    readonly throwsBack: number;
    readonly swarm: Swarm | null;
    readonly holds: Hold | null;
    readonly poison: Poison | null;
    readonly age: number;
    readonly duration: number;
  }
>;

type SavedSpikes = Saved<
  Spikes,
  {
    readonly enemy: { readonly id: number; readonly def: string };
    readonly tower: number;
    readonly seconds: number;
    readonly stepsLeft: number;
  }
>;

type SavedSwarm = Saved<
  ActiveSwarm,
  {
    readonly id: number;
    readonly swarm: Swarm;
    readonly tower: { readonly id: number; readonly def: string };
    readonly at: Vec2;
    readonly stepsLeft: number;
  }
>;

type SavedPile = Saved<
  EggPile,
  {
    readonly mother: number;
    readonly def: string;
    readonly wave: number;
    readonly number: number;
    readonly distance: number;
    readonly health: number;
    readonly hatchIn: number;
  }
>;

type SavedBones = Saved<
  Bones,
  {
    readonly id: number;
    readonly def: string;
    readonly distance: number;
    readonly sideTrack: number | null;
    readonly bareIn: number;
    readonly stepsLeft: number;
    readonly eater: number | null;
  }
>;

type SavedObstacle = Saved<
  Obstacle,
  {
    readonly id: number;
    readonly def: string;
    readonly tile: Vec2;
    readonly wavesLeft: number;
  }
>;

type SavedCrew = Saved<Crew, { readonly obstacle: number; readonly since: number }>;

/** A world as plain data that survives JSON. What the level can work out again is left out. */
export type SavedWorld = Saved<
  Omit<World, 'pathLength' | 'pathTiles'>,
  {
    /** The level's id. */
    readonly level: string;
    readonly rng: Readonly<RngState>;
    readonly status: World['status'];
    readonly paused: boolean;
    readonly money: number;
    readonly lives: number;
    readonly wave: number;
    readonly nextWaveIn: number | null;
    readonly nextWaveAfter: number;
    readonly wavesEnded: number;
    readonly startWait: number;
    readonly waveStep: number;
    readonly spawns: readonly SavedSpawn[];
    readonly enemies: readonly SavedEnemy[];
    readonly nextEnemyId: number;
    readonly towers: readonly SavedTower[];
    readonly nextTowerId: number;
    readonly shots: readonly SavedShot[];
    readonly nextShotId: number;
    readonly swarms: readonly SavedSwarm[];
    readonly nextSwarmId: number;
    readonly piles: readonly SavedPile[];
    readonly bones: readonly SavedBones[];
    readonly obstacles: readonly SavedObstacle[];
    readonly nextObstacleId: number;
    readonly crew: SavedCrew | null;
    readonly flood: number;
    readonly floodLeft: number;
    readonly blizzard: Readonly<Storm> | null;
    readonly blackout: Blackout | null;
    readonly spikes: readonly SavedSpikes[];
    readonly glows: readonly Glow[];
    readonly awake: readonly Awake[];
  }
>;

export function saveWorld(world: World): SavedWorld {
  const { level, pathLength, pathTiles, ...state } = world;
  return {
    ...state,
    level: level.id,
    rng: { ...state.rng },
    crew: state.crew && { ...state.crew },
    blizzard: state.blizzard && { ...state.blizzard },
    glows: state.glows.map((glow) => ({ ...glow })),
    awake: [...state.awake],
    spikes: state.spikes.map(({ enemy, ...spikes }) => ({
      ...spikes,
      enemy: { id: enemy.id, def: enemy.def.id },
    })),
    obstacles: state.obstacles.map((obstacle) => ({ ...obstacle, def: obstacle.def.id })),
    piles: state.piles.map((pile) => ({ ...pile, def: pile.def.id })),
    bones: state.bones.map((bones) => ({ ...bones, def: bones.def.id })),
    spawns: state.spawns.map((spawn) => ({ ...spawn, def: spawn.def.id })),
    enemies: state.enemies.map(({ poison, tar, hurry, ...enemy }) => ({
      ...enemy,
      tar: tar && { ...tar },
      hurry: hurry && { ...hurry },
      def: enemy.def.id,
      poison: poison && {
        ...poison,
        tower: { id: poison.tower.id, def: poison.tower.def.id },
      },
    })),
    towers: state.towers.map(({ mud, stopped, ...tower }) => ({
      ...tower,
      mud: mud && { ...mud },
      stopped: stopped && { ...stopped },
      def: tower.def.id,
    })),
    shots: state.shots.map((shot) => ({ ...shot, def: shot.def.id })),
    swarms: state.swarms.map((swarm) => ({
      ...swarm,
      tower: { id: swarm.tower.id, def: swarm.tower.def.id },
    })),
  };
}

/** Looks up the definitions that a saved game names. */
function finder<Def extends { readonly id: string }>(kind: string, defs: readonly Def[]) {
  return (id: string): Def => {
    const def = defs.find((candidate) => candidate.id === id);
    if (!def) throw new Error(`The level has no ${kind} "${id}"`);
    return def;
  };
}

/** Rebuilds a saved game, to be played on the level it was saved on. */
export function loadWorld(level: LevelDef, saved: SavedWorld): World {
  if (saved.level !== level.id) {
    throw new Error(`The game was saved on level "${saved.level}", not "${level.id}"`);
  }
  const enemyDef = finder('dino', dinosOf(level));
  const obstacleDef = finder('object', [
    ...(level.map.obstacles ?? []).map(({ def }) => def),
    ...dinosOf(level).flatMap(({ sheds }) => sheds?.leaves ?? []),
  ]);
  const towerDef = finder('tower', level.towers.flatMap(formsOf));
  return {
    // For what the level decides. The seed does not matter, as the saved state replaces it.
    ...createWorld(level, 0),
    ...saved,
    level,
    rng: { ...saved.rng },
    crew: saved.crew && { ...saved.crew },
    blizzard: saved.blizzard && { ...saved.blizzard },
    glows: saved.glows.map((glow) => ({ ...glow })),
    awake: [...saved.awake],
    spikes: saved.spikes.map(({ enemy, ...spikes }) => ({
      ...spikes,
      enemy: { id: enemy.id, def: enemyDef(enemy.def) },
    })),
    obstacles: saved.obstacles.map((obstacle) => ({ ...obstacle, def: obstacleDef(obstacle.def) })),
    piles: saved.piles.map((pile) => ({ ...pile, def: enemyDef(pile.def) })),
    bones: saved.bones.map((bones) => ({ ...bones, def: enemyDef(bones.def) })),
    spawns: saved.spawns.map((spawn) => ({ ...spawn, def: enemyDef(spawn.def) })),
    enemies: saved.enemies.map(({ poison, tar, hurry, ...enemy }) => ({
      ...enemy,
      tar: tar && { ...tar },
      hurry: hurry && { ...hurry },
      def: enemyDef(enemy.def),
      poison: poison && {
        ...poison,
        tower: { id: poison.tower.id, def: towerDef(poison.tower.def) },
      },
    })),
    towers: saved.towers.map(({ mud, stopped, ...tower }) => ({
      ...tower,
      mud: mud && { ...mud },
      stopped: stopped && { ...stopped },
      def: towerDef(tower.def),
    })),
    shots: saved.shots.map((shot) => ({ ...shot, def: towerDef(shot.def) })),
    swarms: saved.swarms.map((swarm) => ({
      ...swarm,
      tower: { id: swarm.tower.id, def: towerDef(swarm.tower.def) },
    })),
  };
}
