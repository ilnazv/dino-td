import { pathLength, pathTiles, tileKey } from './path';
import { alongPath, isOnShortcut, type Shortcut, shortcutOf } from './shortcut';
import { dinoStats } from './stats';
import type { LevelDef, MapDef, Vec2 } from './types';
import type { World } from './world';
import type { WorldView } from './worldView';

/** Waves for which lava lies in a bed: the one in which it erupts, and the next. */
const LAVA_WAVES = 2;

/**
 * What is in a bed. It is `quiet` at first, `glows` for the wave before it erupts, is full of `lava` for two waves, and is
 * black `rock` from then on.
 */
export type BedState = 'quiet' | 'glows' | 'lava' | 'rock';

/** What is in a bed while this wave is the latest one that has started. */
export function bedInWave({ eruptions }: LevelDef, bed: number, wave: number): BedState {
  const erupts = eruptions?.[bed] ?? Number.POSITIVE_INFINITY;
  if (wave >= erupts + LAVA_WAVES) return 'rock';
  if (wave >= erupts) return 'lava';
  return wave === erupts - 1 ? 'glows' : 'quiet';
}

/** The number of the bed that a tile lies in, or null. */
export function bedAt({ lavaBeds }: MapDef, { x, y }: Vec2): number | null {
  const bed = lavaBeds?.findIndex(({ tiles }) =>
    tiles.some((tile) => tile.x === x && tile.y === y),
  );
  return bed === undefined || bed < 0 ? null : bed;
}

/** The side track around each bed. */
export function sideTracksOf(map: MapDef): readonly Shortcut[] {
  return (map.lavaBeds ?? []).flatMap((_, sideTrack) => shortcutOf(map, { sideTrack }) ?? []);
}

/** The number of the bed that a tile lies in if it has not cooled yet, or null. */
export function openBedAt({ level, wave }: WorldView, tile: Vec2 | null): number | null {
  const bed = tile && bedAt(level.map, tile);
  return bed === null || bedInWave(level, bed, wave) === 'rock' ? null : bed;
}

/** Whether the next dino that comes to the fork before this bed takes the side track. Between two waves that is one of the next. */
export function leadsAside({ level, wave, status }: WorldView, bed: number): boolean {
  return bedInWave(level, bed, status === 'wave' ? wave : wave + 1) === 'lava';
}

/** Whether no tower can stand here because it is a lava bed that has not cooled yet. */
export function isOnOpenBed(world: WorldView, tile: Vec2): boolean {
  return openBedAt(world, tile) !== null;
}

/** The wave in which a bed erupts, and the one in which dinos cross it again. */
export function lavaWaves({ eruptions }: LevelDef, bed: number): { from: number; until: number } {
  const from = eruptions?.[bed] ?? Number.POSITIVE_INFINITY;
  return { from, until: from + LAVA_WAVES };
}

/** Keys of every tile that dinos may walk on: the road and its side tracks. */
export function roadTiles({ path, lavaBeds = [] }: MapDef): Set<string> {
  return new Set(
    [path, ...lavaBeds.map(({ sideTrack }) => sideTrack)].flatMap((way) => [...pathTiles(way)]),
  );
}

/**
 * Sends dinos that have just come to a fork to the side track if there is lava in the bed ahead. They stay on the way
 * they took, unless they are thrown back to before the fork: then they choose again.
 */
export function takeSideTracks(world: World): void {
  const { level, wave, enemies } = world;
  const { map } = level;
  if (!map.lavaBeds) return;
  const tracks = sideTracksOf(map);
  for (const enemy of enemies) {
    if (enemy.sideTrack !== null) {
      const track = tracks[enemy.sideTrack];
      if (!track || !isOnShortcut(track, enemy.distance)) enemy.sideTrack = null;
    }
    // One that swims or flies has a way of its own, if the map has one for it. No lava touches one in the air.
    const stats = dinoStats(world, enemy);
    if (stats.flies || shortcutOf(map, stats)) continue;
    tracks.forEach((track, bed) => {
      const isNew = enemy.previousDistance <= track.leaves && isOnShortcut(track, enemy.distance);
      if (isNew && bedInWave(level, bed, wave) === 'lava') enemy.sideTrack = bed;
    });
  }
}

/**
 * Whether lava lies on this tile. It fills the bed at once, but waits beside the road for the dinos that had passed the
 * fork before it came.
 */
export function isUnderLava(world: WorldView, tile: Vec2): boolean {
  const { level, wave, enemies } = world;
  const { map } = level;
  const bed = bedAt(map, tile);
  if (bed === null || bedInWave(level, bed, wave) !== 'lava') return false;
  if (!pathTiles(map.path).has(tileKey(tile))) return true;
  const track = shortcutOf(map, { sideTrack: bed });
  return !enemies.some(
    (enemy) =>
      enemy.sideTrack === null &&
      !dinoStats(world, enemy).flies &&
      track &&
      isOnShortcut(track, enemy.distance),
  );
}

const routes = new WeakMap<readonly Vec2[], Map<string, readonly Vec2[]>>();

/** The corners of the way that dinos walk if they come to the forks in this wave. */
export function routeIn(level: LevelDef, wave: number): readonly Vec2[] {
  const { path } = level.map;
  const full = sideTracksOf(level.map).filter((_, bed) => bedInWave(level, bed, wave) === 'lava');
  if (full.length === 0) return path;
  const known = routes.get(path) ?? new Map<string, readonly Vec2[]>();
  routes.set(path, known);
  const key = full.map(({ leaves }) => leaves).join();
  const route = known.get(key) ?? full.reduce(goAround, path);
  known.set(key, route);
  return route;
}

/** A way that takes this side track, which leaves the path and comes back to it at corners or on straight parts. */
export function goAround(path: readonly Vec2[], { line }: Shortcut): readonly Vec2[] {
  const [start, end] = [line[0], line.at(-1)];
  if (!start || !end) return path;
  const [leaves, returns] = [alongPath(path, start), alongPath(path, end)];
  const walked = path.map((_, i) => pathLength(path.slice(0, i + 1)));
  return [
    ...path.filter((_, i) => (walked[i] ?? 0) < leaves),
    ...line,
    ...path.filter((_, i) => (walked[i] ?? 0) > returns),
  ];
}
