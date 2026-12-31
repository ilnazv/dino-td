import { coldAt, feelsCold, thawOn } from '../../src/sim/cold';
import { tunnelsOf } from '../../src/sim/dig';
import { dinosOf } from '../../src/sim/eggs';
import { bedAt, bedInWave, roadTiles, routeIn, sideTracksOf } from '../../src/sim/eruptions';
import { tideOf } from '../../src/sim/flood';
import { ledgeAt } from '../../src/sim/ledges';
import { isLit } from '../../src/sim/light';
import { tilesOf } from '../../src/sim/obstacles';
import { lengthOf, pathLength, pathTiles, pointAt, tileKey } from '../../src/sim/path';
import { tilesFromRiver } from '../../src/sim/river';
import { isOnShortcut, type Shortcut, shortcutOf, wayAt } from '../../src/sim/shortcut';
import { towerStats } from '../../src/sim/stats';
import type { EnemyDef, MapDef, TowerDef, Vec2 } from '../../src/sim/types';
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
  /** Never builds on black rock, or next to a side track. */
  readonly offLava?: boolean;
  /** Builds only on warm or only on cold tiles. */
  readonly ground?: 'warm' | 'cold';
  /** On a dark map, builds only where the lights of the map show some road in range, or only where they show none. */
  readonly light?: 'lit' | 'dark';
}

/**
 * The free tiles where a tower would help, best first. For an upgrade, the tiles of the towers that could get it.
 * Attackers go where they cover the most path; tar goes where it helps the most attackers. Whether there is money for the
 * tower does not matter, but on a rock ledge, where it costs more, it has to help more too.
 */
export function rankTiles(
  world: WorldView,
  tower: TowerDef,
  { later = nextCost(world, tower), offLedges, offLava, ground, light }: Taste = {},
): RankedTile[] {
  const { map } = world.level;
  const ways = sampleWays(world);
  const shares = walkedShares(world, ways.length);
  const open = openShares(world, tower, ways.length);
  const usual = towerStats(world, { def: tower, tile: null });
  const built = world.towers.map(({ def, tile }) => {
    const { attack, range } = towerStats(world, { def, tile });
    return { attack, covered: coverage(world, range, tile, ways) };
  });
  /** What each point of the path is worth, next to these other towers. */
  const valuesAmong = (others: typeof built) =>
    ways.map((_, i) => {
      const covering = others.filter(({ covered }) => covered[i]);
      const tarred = !open[i]?.air && covering.some(({ attack }) => attack.kind === 'slow');
      // The small base value lets a first tar sprayer be placed before any attacker.
      if (usual.attack.kind === 'slow') return tarred ? 0 : 0.01 + covering.length;
      return tarred ? 1.5 : 1;
    });
  // The upgrades to come cost the same everywhere, so the more of them, the less the price of building counts.
  const worthOf = (cost: number) =>
    cost === usual.cost ? 1 : (usual.cost + later) / (cost + later);
  const ranked: RankedTile[] = [];
  const seen = seenAlong(world, world.towers, false, ways);
  const aiming = built.filter(({ attack }) => attack.kind !== 'slow');
  const rank = (tile: Vec2, values: readonly number[]) => {
    const { range, cost } = towerStats(world, { def: tower, tile });
    let score = 0;
    const seenWith = seen && seenAlong(world, [...world.towers, { def: tower, tile }], false, ways);
    coverage(world, range, tile, ways).forEach((isCovered, i) => {
      const share = shares[i] ?? 0;
      const works = usual.attack.kind === 'slow' || !seenWith || seenWith[i];
      const { lit = 1, dark = 0 } = open[i] ?? {};
      if (isCovered) score += (values[i] ?? 0) * share * (works ? lit : dark);
      // What it shows to the others.
      if (seenWith?.[i] && !seen?.[i])
        score += share * (lit - dark) * aiming.filter(({ covered }) => covered[i]).length;
    });
    if (score > 0)
      ranked.push({
        tile,
        score:
          score *
          dryShare(world, tile) *
          worthOf(cost) *
          warmShare(world, tower, tile) *
          freeShare(world, tile),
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
      if (offLava && isByLava(map, tile)) continue;
      if (ground && ground !== (coldAt(world, tile) ? 'cold' : 'warm')) continue;
      if (light && light !== (seesLight(world, usual.range, tile) ? 'lit' : 'dark')) continue;
      if (canBuild(rich, tower.id, tile)) rank(tile, values);
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

/** Whether a tile lies in a lava bed, or next to a tile of a side track that is not part of the road as well. */
export function isByLava(map: MapDef, tile: Vec2): boolean {
  if (bedAt(map, tile) !== null) return true;
  const road = pathTiles(map.path);
  for (let i = 0; i < 9; i++) {
    const { x, y } = { x: tile.x - 1 + (i % 3), y: tile.y - 1 + Math.floor(i / 3) };
    if (roadTiles(map).has(tileKey({ x, y })) && !road.has(tileKey({ x, y }))) return true;
  }
  return false;
}

/** What an upgrade of this tower that is not locked costs on average. */
function nextCost(world: WorldView, { upgrades = [] }: TowerDef): number {
  const open = upgrades.filter((upgrade) => !lockOf(world.level, upgrade));
  const costs = open.map((def) => towerStats(world, { def, tile: null }).cost);
  return costs.reduce((sum, cost) => sum + cost, 0) / Math.max(1, costs.length);
}

/**
 * For each point of the ways, the share of the kinds of dinos that a tower can reach there. On soft ground those that dig are
 * out of reach. Only towers that throw straight reach those that fly.
 */
function openShares(world: WorldView, { attack }: TowerDef, count: number) {
  const { level } = world;
  const { map } = level;
  const dinos = map.softGround || map.flight || map.dark ? dinosOf(level) : [];
  const shares = (weight: (dino: EnemyDef) => number, air = false) => {
    let lit = 0;
    let dark = 0;
    for (const dino of dinos) {
      const value = weight(dino);
      lit += value;
      if (dino.shines) dark += value;
    }
    return {
      lit: dinos.length ? lit / dinos.length : 1,
      dark: dark / Math.max(1, dinos.length),
      air,
    };
  };
  const road = shares(() => 1);
  const above = shares(({ digs }) => (digs ? 0 : 1));
  const around = shares(({ takesWing }) => (takesWing ? 0 : 1));
  const flying = shares(({ flies, takesWing, speed }) => {
    if (attack.kind !== 'direct') return 0;
    // A tile of flight gives a tower less time than a tile of walking.
    return takesWing ? speed / takesWing : flies ? 1 : 0;
  }, true);
  const flights = count - flightPoints(map).length;
  const flight = shortcutOf(map, { flies: true });
  return Array.from({ length: count }, (_, i) => {
    if (i >= flights) return flying;
    if (flight && isOnShortcut(flight, i * SAMPLE_GAP)) return around;
    return isSoftAt(map, i) ? above : road;
  });
}

/** Whether the ground is soft at one of the points of `samplePath`. */
export function isSoftAt(map: MapDef, point: number): boolean {
  const along = point * SAMPLE_GAP;
  return tunnelsOf(map).some(({ starts, ends }) => along > starts && along < ends);
}

/** The share of its shots that a tower still throws on a tile, which is less than all of them where it is cold. */
function warmShare(world: WorldView, tower: TowerDef, tile: Vec2): number {
  const cold = feelsCold(tower) ? coldAt(world, tile) : null;
  return cold ? 1 / (1 + cold.longerPercent / 100) : 1;
}

/** The share of the time that a tower is free of ice, roughly. The more of the dinos freeze towers, the less, and the least where it is cold. */
function freeShare(world: WorldView, tile: Vec2): number {
  const coming = world.level.waves.flat();
  const all = coming.reduce((sum, { count }) => sum + count, 0);
  let frozen = 0;
  for (const { enemy, count } of coming) {
    const { freezes } = enemy;
    if (!freezes) continue;
    const inReach = coverage(world, freezes.reach, tile, samplePath(world)).some(Boolean);
    if (inReach) frozen += (count / all) * (freezes.seconds / freezes.everySeconds);
  }
  return 1 - frozen / thawOn(world, tile);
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

/**
 * How much more the towers around a tile throw once a fire burns there, where 1 is a whole tower on the best tile. Counts
 * the tiles that are cold now and have a tower that throws, or room for one.
 */
function warmthGain(
  world: WorldView,
  { x, y }: Vec2,
  worthOf: (tile: Vec2) => number,
  hasRoom: (tile: Vec2) => boolean,
): number {
  let gain = 0;
  for (let i = 0; i < 9; i++) {
    const tile = { x: x - 1 + (i % 3), y: y - 1 + Math.floor(i / 3) };
    const cold = i === 4 ? null : coldAt(world, tile);
    if (!cold) continue;
    const tower = world.towers.find(({ tile: at }) => at.x === tile.x && at.y === tile.y);
    if (tower ? !feelsCold(tower.def) : !hasRoom(tile)) continue;
    gain += (1 - 1 / (1 + cold.longerPercent / 100)) * worthOf(tile);
  }
  return gain;
}

/**
 * The objects that can be cleared before the last wave starts, best first: those that block a tile near the path, and
 * burned-out fires with cold tiles around them.
 */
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
    const hasRoom = (tile: Vec2) => canBuild(rich, def.id, tile);
    return { def, covered, hasRoom, best: Math.max(1, ...free.map(covered)) };
  });
  return world.obstacles
    .filter(({ wavesLeft }) => wavesLeft < waves.length - world.wave)
    .map((object) => {
      const worth = kinds.flatMap(({ def, covered, hasRoom, best }) => {
        const worthOf = (tile: Vec2) => covered(tile) / best;
        if (!object.def.lights) return tilesOf(object).map(worthOf);
        return feelsCold(def) ? [warmthGain(world, object.tile, worthOf, hasRoom)] : [];
      });
      return { id: object.id, score: Math.max(0, ...worth) / object.wavesLeft };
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

/**
 * Points along the road, followed by those along the side tracks around lava and the ways of swimmers and of flyers, if the map
 * has them.
 */
function sampleWays(world: WorldView): readonly Vec2[] {
  const { map } = world.level;
  const known = ways.get(map);
  if (known) return known;
  const road = sample(map.path);
  const others = [
    ...sideTracksOf(map).flatMap(pointsOf),
    ...pointsOf(shortcutOf(map, { swims: true })),
    ...flightPoints(map),
  ];
  const points = others.length > 0 ? [...road, ...others] : road;
  ways.set(map, points);
  return points;
}

/** For each point of `sampleWays`, the share of the waves still to come in which dinos walk there. */
function walkedShares({ level, wave }: WorldView, count: number): readonly number[] {
  const { map, waves } = level;
  const next = Math.min(wave + 1, waves.length);
  const coming = waves.slice(next - 1).map((_, i) => next + i);
  const tracks = sideTracksOf(map).map((track, bed) => ({
    track,
    share: coming.filter((each) => bedInWave(level, bed, each) === 'lava').length / coming.length,
  }));
  const shares = [
    ...sample(map.path).map((_, i) => {
      const around = tracks.find(({ track }) => isOnShortcut(track, i * SAMPLE_GAP));
      return 1 - (around?.share ?? 0);
    }),
    ...tracks.flatMap(({ track, share }) => pointsOf(track).map(() => share)),
  ];
  // Swimmers and flyers keep to their ways in every wave.
  return Array.from({ length: count }, (_, i) => shares[i] ?? 1);
}

function pointsOf(shortcut: Shortcut | null): readonly Vec2[] {
  const { line, length } = shortcut ?? { line: [], length: 0 };
  const count = Math.floor(length / SAMPLE_GAP);
  return Array.from({ length: count }, (_, i) => pointAt(line, (i + 0.5) * SAMPLE_GAP));
}

const flightPoints = (map: MapDef) => pointsOf(shortcutOf(map, { flies: true }));

interface Crossing {
  readonly points: readonly Vec2[];
  readonly inAir: readonly boolean[];
  readonly lengths: readonly number[];
}

const crossings = new WeakMap<MapDef, Crossing>();

/** Sample the two walks and the flight between them by distance travelled, skipping the road under the flight. */
export function sampleCrossing(map: MapDef): Crossing | null {
  const flight = shortcutOf(map, { flies: true });
  if (!flight) return null;
  const known = crossings.get(map);
  if (known) return known;
  const points: Vec2[] = [];
  const inAir: boolean[] = [];
  const lengths: number[] = [];
  const part = (line: readonly Vec2[], start: number, length: number, flying: boolean) => {
    if (length <= 0) return;
    const count = Math.ceil(length / SAMPLE_GAP);
    const gap = length / count;
    for (let i = 0; i < count; i++) {
      points.push(pointAt(line, start + (i + 0.5) * gap));
      inAir.push(flying);
      lengths.push(gap);
    }
  };
  part(map.path, 0, flight.leaves, false);
  part(flight.line, 0, flight.length, true);
  part(map.path, flight.returns, pathLength(map.path) - flight.returns, false);
  const crossing = { points, inAir, lengths };
  crossings.set(map, crossing);
  return crossing;
}

const flown = new WeakMap<object, readonly Vec2[]>();

/** Where dinos that fly are when others are at the points of `samplePath`. */
export function sampleFlight(world: WorldView): readonly Vec2[] {
  const { map } = world.level;
  if (!map.flight) return samplePath(world);
  const known = flown.get(map);
  if (known) return known;
  const points = samplePath(world).map((_, i) => wayAt(map, { flies: true }, i * SAMPLE_GAP));
  flown.set(map, points);
  return points;
}

/**
 * For each of these points of a dark map, whether these towers would see a dino there, or one that `hides`: in the light,
 * also of their own lamps, or with tar, lava or brew on it. Null on a map that is not dark.
 */
export function seenAlong(
  world: WorldView,
  towers: readonly Placed[],
  hides = false,
  points = samplePath(world),
): readonly boolean[] | null {
  if (!world.level.map.dark) return null;
  const pouring = towers.flatMap(({ def, tile }) => {
    const { attack, range } = towerStats(world, { def, tile });
    return attack.kind === 'slow' ? [coverage(world, range, tile, points)] : [];
  });
  return points.map(
    (point, i) =>
      pouring.some((covered) => covered[i]) || isLit(world, point, hides, towers, false),
  );
}

/** Whether the lights of a map show some of the road in this range around a tile, without any lamps. */
function seesLight(world: WorldView, range: number, tile: Vec2): boolean {
  const points = samplePath(world);
  const covered = coverage(world, range, tile, points);
  return points.some((point, i) => covered[i] && isLit(world, point, false, [], false));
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
