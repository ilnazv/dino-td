import { pointAt } from '../../src/sim/path';
import { type TowerStats, towerStats } from '../../src/sim/stats';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { canBuild } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';

export interface RankedTile {
  readonly tile: Vec2;
  readonly score: number;
}

/**
 * The free tiles where a tower would help, best first. Attackers go where they cover the most path;
 * tar goes where it helps the most attackers. Whether there is money for the tower does not matter.
 */
export function rankTiles(world: WorldView, tower: TowerDef): RankedTile[] {
  const { map } = world.level;
  const stats = towerStats(world, { def: tower });
  const built = world.towers.map(({ def, tile }) => ({ tile, stats: towerStats(world, { def }) }));
  const values = samplePath(world).map((point) => {
    const covering = built.filter(({ tile, stats }) => covers(stats, tile, point));
    const tarred = covering.some(({ stats }) => stats.attack.kind === 'slow');
    // The small base value lets a first tar sprayer be placed before any attacker.
    if (stats.attack.kind === 'slow') return { point, value: tarred ? 0 : 0.01 + covering.length };
    return { point, value: tarred ? 1.5 : 1 };
  });
  const rich: WorldView = { ...world, money: Number.POSITIVE_INFINITY };
  const ranked: RankedTile[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = { x, y };
      if (!canBuild(rich, tower.id, tile)) continue;
      let score = 0;
      for (const { point, value } of values) if (covers(stats, tile, point)) score += value;
      if (score > 0) ranked.push({ tile, score });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

export function covers({ range }: TowerStats, tile: Vec2, point: Vec2): boolean {
  return Math.hypot(point.x - tile.x, point.y - tile.y) <= range;
}

/** How far apart the points of `samplePath` are, in tiles. */
export const SAMPLE_GAP = 0.25;

const samples = new WeakMap<object, readonly Vec2[]>();

/** Points along the path, worked out once for each map. */
export function samplePath({ level, pathLength }: WorldView): readonly Vec2[] {
  const known = samples.get(level.map);
  if (known) return known;
  const count = Math.floor(pathLength / SAMPLE_GAP) + 1;
  const points = Array.from({ length: count }, (_, i) => pointAt(level.map.path, i * SAMPLE_GAP));
  samples.set(level.map, points);
  return points;
}
