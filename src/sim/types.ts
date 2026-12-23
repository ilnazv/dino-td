/** A position on the map grid. Tile centres sit on whole numbers. */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface MapDef {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Corner tiles of the enemy route, joined by straight horizontal or vertical runs. */
  readonly path: readonly Vec2[];
}

export type EnemyKind = 'compy' | 'raptor' | 'triceratops';

export interface EnemyDef {
  readonly kind: EnemyKind;
  /** Tiles per second. */
  readonly speed: number;
  readonly health: number;
  /** Subtracted from the damage of every hit. */
  readonly armor: number;
  /** Money paid for defeating it. */
  readonly reward: number;
  /** Lives the player loses if it escapes. */
  readonly livesLost: number;
}

interface TowerBase {
  readonly name: string;
  readonly cost: number;
  /** Tiles from the tower's centre. */
  readonly range: number;
}

/** Hits one enemy at once. */
export interface SpearDef extends TowerBase {
  readonly kind: 'spear';
  readonly damage: number;
  readonly shotsPerSecond: number;
}

/** Lobs a stone at where an enemy is, hitting everyone near the spot when it lands. */
export interface CatapultDef extends TowerBase {
  readonly kind: 'catapult';
  readonly damage: number;
  readonly shotsPerSecond: number;
  /** Tiles from the landing point. */
  readonly splashRadius: number;
  /** Seconds a stone is in the air, whatever the distance. */
  readonly flightTime: number;
}

/** Slows every enemy in range, all the time. */
export interface TarDef extends TowerBase {
  readonly kind: 'tar';
  /** Speed taken away, in whole percent. Slows do not add up: the strongest one applies. */
  readonly slowPercent: number;
}

export type TowerDef = SpearDef | CatapultDef | TarDef;
export type TowerKind = TowerDef['kind'];

/** A run of identical enemies within a wave. */
export interface EnemyGroup {
  readonly enemy: EnemyDef;
  readonly count: number;
  /** Seconds from the start of the wave to the group's first enemy. */
  readonly start: number;
  /** Seconds between enemies. */
  readonly interval: number;
}

export type WaveDef = readonly EnemyGroup[];

export interface LevelDef {
  readonly map: MapDef;
  readonly waves: readonly WaveDef[];
  /** Tiles that enemies walk outside the map before they reach the path's first tile. */
  readonly approach: number;
  readonly startingMoney: number;
  readonly startingLives: number;
  /** Share of a tower's cost paid back when it is sold, in whole percent. */
  readonly refundPercent: number;
}
