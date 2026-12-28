import { coldAt, feelsCold } from '../../src/sim/cold';
import { tunnelsOf } from '../../src/sim/dig';
import { dinosOf } from '../../src/sim/eggs';
import { tideOf } from '../../src/sim/flood';
import { ledgeAt } from '../../src/sim/ledges';
import { tilesOf } from '../../src/sim/obstacles';
import { lengthOf, pointAt } from '../../src/sim/path';
import { tilesFromRiver } from '../../src/sim/river';
import { shortcutOf } from '../../src/sim/shortcut';
import { towerStats } from '../../src/sim/stats';
import type { MapDef, TowerDef, Vec2 } from '../../src/sim/types';
import { lockOf } from '../../src/sim/unlocks';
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

/** Each unlocked upgrade that some tower on the map could get next. */
export function nextUpgrades(world: WorldView): readonly TowerDef[] {
  const next = new Set(world.towers.flatMap(({ def }) => def.upgrades ?? []));
  return [...next].filter((upgrade) => !lockOf(world.level, upgrade));
}

export interface RankedTile {
  readonly tile: Vec2;
  readonly score: number;
}

/** How to choose a tile. */
export interface Taste {
  /** Money that upgrades of this one tower will cost later. By default, what a usual next one costs. */
  readonly later?: number;
  /** Never builds on rock ledges. */
  readonly offLedges?: boolean;
}

/**
 * The free tiles where a tower would help, best first. For an upgrade, the tiles of the towers that could get it.
 * Attackers go where they cover the most path; tar goes where it helps the most attackers. Whether there is money for the
 * tower does not matter, but on a rock ledge, where it costs more, it has to help more too.
 */
export function rankTiles(
  world: WorldView,
  tower: TowerDef,
  { later = nextCost(world, tower), offLedges = false }: Taste = {},
): RankedTile[] {
  const { map } = world.level;
  const ways = sampleWays(world);
  const open = openShares(world, ways.length);
  const usual = towerStats(world, { def: tower, tile: null });
  const built = world.towers.map(({ def, tile }) => {
    const { attack, range } = towerStats(world, { def, tile });
    return { attack, covered: coverage(world, range, tile, ways) };
  });
  /** What each point of the path is worth, next to these other towers. */
  const valuesAmong = (others: typeof built) =>
    ways.map((_, i) => {
      const covering = others.filter(({ covered }) => covered[i]);
      const tarred = covering.some(({ attack }) => attack.kind === 'slow');
      // The small base value lets a first tar sprayer be placed before any attacker.
      if (usual.attack.kind === 'slow') return tarred ? 0 : 0.01 + covering.length;
      return tarred ? 1.5 : 1;
    });
  // The upgrades to come cost the same everywhere, so the more of them, the less the price of building counts.
  const worthOf = (cost: number) =>
    cost === usual.cost ? 1 : (usual.cost + later) / (cost + later);
  const ranked: RankedTile[] = [];
  const rank = (tile: Vec2, values: readonly number[]) => {
    const { range, cost } = towerStats(world, { def: tower, tile });
    let score = 0;
    coverage(world, range, tile, ways).forEach((isCovered, i) => {
      if (isCovered) score += (values[i] ?? 0) * (open[i] ?? 1);
    });
    if (score > 0)
      ranked.push({
        tile,
        score: score * dryShare(world, tile) * warmShare(world, tower, tile) * worthOf(cost),
      });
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
      if (offLedges && ledgeAt(map, tile)) continue;
      if (canBuild(rich, tower.id, tile)) rank(tile, values);
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

/** The share of its shots that a tower still throws on a tile, which is less than all of them where it is cold. */
function warmShare(world: WorldView, tower: TowerDef, tile: Vec2): number {
  const cold = feelsCold(tower) ? coldAt(world, tile) : null;
  return cold ? 1 / (1 + cold.longerPercent / 100) : 1;
}

/** What an upgrade of this tower that is not locked costs on average. */
function nextCost(world: WorldView, { upgrades = [] }: TowerDef): number {
  const open = upgrades.filter((upgrade) => !lockOf(world.level, upgrade));
  const costs = open.map((def) => towerStats(world, { def, tile: null }).cost);
  return costs.reduce((sum, cost) => sum + cost, 0) / Math.max(1, costs.length);
}

/** For each of the first points of the ways, the share of the kinds of dinos that are not below ground there. */
function openShares({ level }: WorldView, count: number): readonly number[] {
  const tunnels = tunnelsOf(level.map);
  const dinos = tunnels.length > 0 ? dinosOf(level) : [];
  const above = dinos.filter(({ digs }) => !digs).length / Math.max(1, dinos.length);
  return Array.from({ length: count }, (_, i) => (isSoftAt(level.map, i) ? above : 1));
}

/** Whether the ground is soft at one of the points of `samplePath`. */
export function isSoftAt(map: MapDef, point: number): boolean {
  const along = point * SAMPLE_GAP;
  return tunnelsOf(map).some(({ starts, ends }) => along > starts && along < ends);
}

/** The share of the waves in which the river does not cover a tile. */
function dryShare({ level }: WorldView, tile: Vec2): number {
  if (!level.tides) return 1;
  const edge = tilesFromRiver(level.map, tile);
  return level.tides.filter((_, i) => tideOf(level, i + 1) <= edge).length / level.tides.length;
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
    const covered = (tile: Vec2) => {
      const { range } = towerStats(world, { def, tile });
      return coverage(world, range, tile, sampleWays(world)).filter(Boolean).length;
    };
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

const ways = new WeakMap<object, readonly Vec2[]>();

/** The same, followed by those along the way of swimmers, if the map has one. */
function sampleWays(world: WorldView): readonly Vec2[] {
  const { map } = world.level;
  const known = ways.get(map);
  if (known) return known;
  const road = samplePath(world);
  const { line, length } = shortcutOf(map) ?? { line: [], length: 0 };
  const count = Math.floor(length / SAMPLE_GAP);
  const swims = Array.from({ length: count }, (_, i) => pointAt(line, (i + 0.5) * SAMPLE_GAP));
  const points = count > 0 ? [...road, ...swims] : road;
  ways.set(map, points);
  return points;
}

const coverages = new WeakMap<object, Map<string, readonly boolean[]>>();

/** For each of these points, whether a tower with this range covers it from this tile. Worked out once. */
export function coverage(
  world: WorldView,
  range: number,
  { x, y }: Vec2,
  points = samplePath(world),
): readonly boolean[] {
  const ofPoints = coverages.get(points) ?? new Map<string, readonly boolean[]>();
  coverages.set(points, ofPoints);
  const key = `${range} ${x},${y}`;
  const known = ofPoints.get(key);
  if (known) return known;
  const covered = points.map((point) => lengthOf(point.x - x, point.y - y) <= range);
  ofPoints.set(key, covered);
  return covered;
}
