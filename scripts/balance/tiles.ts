import { bedInWave, routeIn } from '../../src/sim/eruptions';
import { tideOf } from '../../src/sim/flood';
import { tilesOf } from '../../src/sim/obstacles';
import { lengthOf, pathLength, pointAt } from '../../src/sim/path';
import { tilesFromRiver } from '../../src/sim/river';
import { type Detour, detourOf, isOnDetour, shortcutOf } from '../../src/sim/shortcut';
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

/**
 * The free tiles where a tower would help, best first. For an upgrade, the tiles of the towers that could get it.
 * Attackers go where they cover the most path;
 * tar goes where it helps the most attackers. Whether there is money for the tower does not matter.
 */
export function rankTiles(world: WorldView, tower: TowerDef): RankedTile[] {
  const { map } = world.level;
  const ways = sampleWays(world);
  const shares = walkedShares(world);
  const stats = towerStats(world, { def: tower, tile: null });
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
      if (stats.attack.kind === 'slow') return tarred ? 0 : 0.01 + covering.length;
      return tarred ? 1.5 : 1;
    });
  const ranked: RankedTile[] = [];
  const rank = (tile: Vec2, values: readonly number[]) => {
    let score = 0;
    coverage(world, stats.range, tile, ways).forEach((isCovered, i) => {
      if (isCovered) score += (values[i] ?? 0) * (shares[i] ?? 0);
    });
    if (score > 0) ranked.push({ tile, score: score * dryShare(world, tile) });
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
    const { range } = towerStats(world, { def, tile: null });
    const covered = (tile: Vec2) =>
      coverage(world, range, tile, sampleWays(world)).filter(Boolean).length;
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

/** Points along the way that dinos walk in the next wave, worked out once for each way. */
export function samplePath({ level, wave }: WorldView): readonly Vec2[] {
  return sample(routeIn(level, Math.min(wave + 1, level.waves.length)));
}

function sample(route: readonly Vec2[]): readonly Vec2[] {
  const known = samples.get(route);
  if (known) return known;
  const count = Math.floor(pathLength(route) / SAMPLE_GAP) + 1;
  const points = Array.from({ length: count }, (_, i) => pointAt(route, i * SAMPLE_GAP));
  samples.set(route, points);
  return points;
}

const ways = new WeakMap<object, readonly Vec2[]>();

/** Points along the road, followed by those along the way of swimmers and the side tracks around lava, if the map has any. */
function sampleWays(world: WorldView): readonly Vec2[] {
  const { map } = world.level;
  const known = ways.get(map);
  if (known) return known;
  const road = sample(map.path);
  const detours = [shortcutOf(map), ...sideTracks(map)].flatMap((way) => (way ? along(way) : []));
  const points = detours.length > 0 ? [...road, ...detours] : road;
  ways.set(map, points);
  return points;
}

const sideTracks = ({ path, lavaBeds = [] }: MapDef) =>
  lavaBeds.map(({ sideTrack }) => detourOf(path, sideTrack));

const along = ({ line, length }: Detour): readonly Vec2[] =>
  Array.from({ length: Math.floor(length / SAMPLE_GAP) }, (_, i) =>
    pointAt(line, (i + 0.5) * SAMPLE_GAP),
  );

/** For each point of `sampleWays`, the share of the waves still to come in which dinos walk there. */
function walkedShares({ level, wave }: WorldView): readonly number[] {
  const { map, waves } = level;
  const next = Math.min(wave + 1, waves.length);
  const coming = waves.slice(next - 1).map((_, i) => next + i);
  const tracks = sideTracks(map).map((track, bed) => ({
    track,
    share: coming.filter((each) => bedInWave(level, bed, each) === 'lava').length / coming.length,
  }));
  const swims = shortcutOf(map);
  return [
    ...sample(map.path).map((_, i) => {
      const around = tracks.find(({ track }) => isOnDetour(track, i * SAMPLE_GAP));
      return 1 - (around?.share ?? 0);
    }),
    ...(swims ? along(swims).map(() => 1) : []),
    ...tracks.flatMap(({ track, share }) => along(track).map(() => share)),
  ];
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
