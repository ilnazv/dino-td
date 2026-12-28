import { pathLength, pathTiles, tileKey } from './path';
import { detourOf, isOnDetour } from './shortcut';
import { dinoStats } from './stats';
import type { LavaBedDef, LevelDef, MapDef, Vec2 } from './types';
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

/** Whether no tower can stand here because it is a lava bed that has not cooled yet. */
export function isOnOpenBed({ level, wave }: WorldView, tile: Vec2): boolean {
  const bed = bedAt(level.map, tile);
  return bed !== null && bedInWave(level, bed, wave) !== 'rock';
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
  const { path, lavaBeds } = level.map;
  if (!lavaBeds) return;
  const tracks = lavaBeds.map(({ sideTrack }) => detourOf(path, sideTrack));
  for (const enemy of enemies) {
    if (enemy.sideTrack !== null) {
      const track = tracks[enemy.sideTrack];
      if (!track || !isOnDetour(track, enemy.distance)) enemy.sideTrack = null;
    }
    if (dinoStats(world, enemy).swims) continue;
    tracks.forEach((track, bed) => {
      const isNew = enemy.previousDistance <= track.leaves && isOnDetour(track, enemy.distance);
      if (isNew && bedInWave(level, bed, wave) === 'lava') enemy.sideTrack = bed;
    });
  }
}

/**
 * Whether lava lies on this tile. It fills the bed at once, but waits beside the road for the dinos that had passed the
 * fork before it came.
 */
export function isUnderLava({ level, wave, enemies }: WorldView, tile: Vec2): boolean {
  const { path, lavaBeds } = level.map;
  const bed = bedAt(level.map, tile);
  const track = bed === null ? undefined : lavaBeds?.[bed]?.sideTrack;
  if (bed === null || !track || bedInWave(level, bed, wave) !== 'lava') return false;
  if (!pathTiles(path).has(tileKey(tile))) return true;
  const detour = detourOf(path, track);
  return !enemies.some(
    ({ sideTrack, distance }) => sideTrack === null && isOnDetour(detour, distance),
  );
}

const routes = new WeakMap<readonly Vec2[], Map<string, readonly Vec2[]>>();

/** The corners of the way that dinos walk if they come to the forks in this wave. */
export function routeIn(level: LevelDef, wave: number): readonly Vec2[] {
  const { path, lavaBeds = [] } = level.map;
  const full = lavaBeds.filter((_, bed) => bedInWave(level, bed, wave) === 'lava');
  if (full.length === 0) return path;
  const known = routes.get(path) ?? new Map<string, readonly Vec2[]>();
  routes.set(path, known);
  const key = full.map((bed) => lavaBeds.indexOf(bed)).join();
  const route = known.get(key) ?? full.reduce(goAround, path);
  known.set(key, route);
  return route;
}

/** A way that takes the side track of this bed. */
export function goAround(path: readonly Vec2[], { sideTrack }: LavaBedDef): readonly Vec2[] {
  const { leaves, returns } = detourOf(path, sideTrack);
  const walked = path.map((_, i) => pathLength(path.slice(0, i + 1)));
  return [
    ...path.filter((_, i) => (walked[i] ?? 0) < leaves),
    ...sideTrack,
    ...path.filter((_, i) => (walked[i] ?? 0) > returns),
  ];
}
