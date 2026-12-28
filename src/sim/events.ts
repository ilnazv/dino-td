import type { EnemyDef, TowerDef } from './types';
import type { EggPile, Obstacle, Shot } from './world';
import type { DeepReadonly } from './worldView';

/** The tower that caused something, which may have been sold since. */
interface TowerSource {
  readonly id: number;
  readonly def: TowerDef;
}

/** The dino something happened to, which may be gone from the world by now. */
interface EnemySource {
  readonly id: number;
  readonly def: EnemyDef;
}

type Happening =
  /** `tower` is what it is now, so after an upgrade the new one. */
  | { type: 'towerBuilt' | 'towerUpgraded' | 'towerSold'; tower: TowerSource }
  /** The shot as it left its tower. */
  | { type: 'shotFired'; shot: Shot }
  /** The shot arrived. One still flying when its wave ends never does. */
  | { type: 'shotLanded'; shot: Shot }
  /** Harm over time, such as from poison, lava or hornets, is not reported. `harm` is the health the dino lost, which is none if its armor absorbed the hit. */
  | { type: 'dinoHit'; enemy: EnemySource; tower: TowerSource; harm: number }
  /** By the hit, the poison, the lava or the hornets that took its last health. `reward` is the money paid for it. */
  | { type: 'dinoDefeated'; enemy: EnemySource; tower: TowerSource; reward: number }
  /** A plate blocked the whole hit and fell off, so there is no `dinoHit`. */
  | { type: 'plateLost'; enemy: EnemySource; tower: TowerSource }
  /** It was hit for the first time, and runs. */
  | { type: 'dinoCharged'; enemy: EnemySource }
  /** It stands still and makes the dinos near it hurry. */
  | { type: 'dinoHonked'; enemy: EnemySource }
  /** Mud flies at the tower, which sees less far from now on. */
  | { type: 'mudSpat'; enemy: EnemySource; tower: TowerSource }
  /** It came past the tower and took money from the player. */
  | { type: 'moneyStolen'; enemy: EnemySource; tower: TowerSource; money: number }
  /** It was defeated, and the player got back all that it had stolen. */
  | { type: 'lootDropped'; enemy: EnemySource; money: number }
  /** It stands still to eat the bones of a dino that fell. */
  | { type: 'mealStarted'; enemy: EnemySource }
  /** Its tail hits the tower, which stands still for a while from now on. */
  | { type: 'towerClubbed'; enemy: EnemySource; tower: TowerSource }
  /** It has gone below on soft ground. */
  | { type: 'dinoDug'; enemy: EnemySource }
  /** A stone brought its tunnel down, so it is above again. */
  | { type: 'tunnelFell'; enemy: EnemySource }
  /** It stands still, and the river comes over its banks. */
  | { type: 'floodRoared'; enemy: EnemySource }
  /** It stands still and turns to the towers that it is going to roar at. */
  | { type: 'breathTaken'; enemy: EnemySource }
  /** It roars, and all towers with people in front of it stop. */
  | { type: 'terrorRoared'; enemy: EnemySource }
  /** It swallowed the prey, which pays nothing, and got `healed` health back. */
  | { type: 'dinoDevoured'; enemy: EnemySource; prey: EnemySource; healed: number }
  /** A boss has come onto the map. */
  | { type: 'bossArrived'; enemy: EnemySource }
  /** It stops to lay a pile of eggs, which is there once it is done. */
  | { type: 'layingStarted'; enemy: EnemySource }
  /** The pile as it hatched. */
  | { type: 'eggsHatched'; pile: EggPile }
  /** One of its piles has hatched. It stands still and makes the dinos near it hurry. */
  | { type: 'motherScreamed'; enemy: EnemySource }
  /** Nothing is left of the pile, so nobody hatches. */
  | { type: 'eggsSmashed'; pile: EggPile; tower: TowerSource }
  | { type: 'dinoEscaped'; enemy: EnemySource; livesLost: number }
  /** By the player or by itself. `bonus` is the money paid for starting it early. */
  | { type: 'waveStarted'; wave: number; bonus: number }
  /**
   * No dino is left, or the game is lost. `wave` is the latest one started. One that was still running when
   * the next was started ends together with it. `reward` is the money paid for all that ended.
   */
  | { type: 'waveEnded'; wave: number; reward: number }
  /** The crew finished its work on an object, which has left the world. */
  | { type: 'obstacleCleared'; obstacle: Obstacle };

/** Something that happened in the game. The world does not keep these: whoever causes them gets them. */
export type GameEvent = DeepReadonly<Happening>;
