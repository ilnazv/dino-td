import { tilesOf } from '../../src/sim/obstacles';
import { pointAt } from '../../src/sim/path';
import { type TowerStats, towerStats } from '../../src/sim/stats';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, canBuild, canUpgrade, type World } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';

/** A tower that stands on the map, or that a player thinks of building or of turning one into. */
export interface Placed {
  readonly def: TowerDef;
  readonly tile: Vec2;
}

/** Builds a tower, or turns the one on that tile into it. Returns whether there was money for it. */
export function place(world: World, { def, tile }: Placed): boolean {
  const { x, y } = tile;
  const standing = world.towers.find((tower) => tower.tile.x === x && tower.tile.y === y);
  if (!standing) {
    if (!canBuild(world, def.id, tile)) return false;
    applyCommand(world, { type: 'buildTower', tower: def.id, tile });
    return true;
  }
  if (!canUpgrade(world, standing, def.id)) return false;
  applyCommand(world, { type: 'upgradeTower', id: standing.id, to: def.id });
  return true;
}

/** Each upgrade that some tower on the map could get next. */
export function nextUpgrades(world: WorldView): readonly TowerDef[] {
  return [...new Set(world.towers.flatMap(({ def }) => def.upgrades ?? []))];
}

export interface RankedTile {
  readonly tile: Vec2;
  readonly score: number;
}

/**
 * The free tiles where a tower would help, best first. For an upgrade, the tiles of the towers that could get it.
 * Attackers go where they cover the most path;
 * tar goes where it helps the most attackers. Whether there is money for the tower does not matter.
 */
export function rankTiles(world: WorldView, tower: TowerDef): RankedTile[] {
  const { map } = world.level;
  const stats = towerStats(world, { def: tower });
  const built = world.towers.map(({ def, tile }) => ({ tile, stats: towerStats(world, { def }) }));
  /** What each point of the path is worth, next to these other towers. */
  const valuesAmong = (others: typeof built) =>
    samplePath(world).map((point) => {
      const covering = others.filter(({ tile, stats }) => covers(stats, tile, point));
      const tarred = covering.some(({ stats }) => stats.attack.kind === 'slow');
      // The small base value lets a first tar sprayer be placed before any attacker.
      if (stats.attack.kind === 'slow')
        return { point, value: tarred ? 0 : 0.01 + covering.length };
      return { point, value: tarred ? 1.5 : 1 };
    });
  const ranked: RankedTile[] = [];
  const rank = (tile: Vec2, values: ReturnType<typeof valuesAmong>) => {
    let score = 0;
    for (const { point, value } of values) if (covers(stats, tile, point)) score += value;
    if (score > 0) ranked.push({ tile, score });
  };
  if (!world.level.towers.includes(tower)) {
    world.towers.forEach(({ def, tile }, i) => {
      // It takes the place of the old tower, so that one does not count.
      if (def.upgrades?.includes(tower)) rank(tile, valuesAmong(built.filter((_, k) => k !== i)));
    });
    return ranked.sort((a, b) => b.score - a.score);
  }
  const values = valuesAmong(built);
  const rich: WorldView = { ...world, money: Number.POSITIVE_INFINITY };
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = { x, y };
      if (canBuild(rich, tower.id, tile)) rank(tile, values);
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

export interface RankedObject {
  readonly id: number;
  /** How good its best tile is, where 1 is as good as the best free one, for each wave of work left. */
  readonly score: number;
}

/** The objects that can be cleared before the last wave starts and block a tile near the path, best first. */
export function rankObjects(world: WorldView): RankedObject[] {
  const { map, towers, waves } = world.level;
  const rich: WorldView = { ...world, money: Number.POSITIVE_INFINITY };
  const all = Array.from({ length: map.width * map.height }, (_, i) => ({
    x: i % map.width,
    y: Math.floor(i / map.width),
  }));
  const kinds = towers.map((def) => {
    const stats = towerStats(world, { def });
    const covered = (tile: Vec2) =>
      samplePath(world).filter((point) => covers(stats, tile, point)).length;
    const free = all.filter((tile) => canBuild(rich, def.id, tile));
    return { covered, best: Math.max(1, ...free.map(covered)) };
  });
  return world.obstacles
    .filter(({ wavesLeft }) => wavesLeft < waves.length - world.wave)
    .map((object) => {
      const worth = kinds.flatMap(({ covered, best }) =>
        tilesOf(object).map((tile) => covered(tile) / best),
      );
      return { id: object.id, score: Math.max(...worth) / object.wavesLeft };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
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
