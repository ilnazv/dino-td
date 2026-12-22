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

export interface EnemyDef {
  readonly id: string;
  /** Tiles per second. */
  readonly speed: number;
}
