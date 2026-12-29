import { isAwake } from './mushrooms';
import { pathLength, pointAt } from './path';
import { placeOf } from './shortcut';
import { towerStats } from './stats';
import type { LightDef, MapDef, TowerDef, Vec2 } from './types';
import type { WorldView } from './worldView';

/** A round place that something lights up. */
export interface Lit {
  readonly at: Vec2;
  /** Tiles that it reaches. */
  readonly radius: number;
  /** All but lamps show even dinos that hide. */
  readonly kind: LightDef['kind'] | 'lamp' | 'glow';
}

/** A tower that stands on the map, or one that is only thought of, to see what its light would add. */
export interface Planned {
  readonly def: TowerDef;
  readonly tile: Vec2;
}

type Test = (kind: Lit['kind'], at: Vec2, radius: number) => boolean;

/**
 * Whether `test` is true for a light of a dark map: one that stands on it, the lamp of a tower, or lava, and if `passing`
 * also what glows for a while. Towers ask this for every dino in every step, so it makes no list.
 */
function someLight(
  world: WorldView,
  test: Test,
  towers: readonly Planned[],
  passing: boolean,
): boolean {
  const { dark } = world.level.map;
  if (!dark) return false;
  return (
    dark.lights.some(({ kind, at, radius }) => kind !== 'mushroom' && test(kind, at, radius)) ||
    towers.some((tower) => {
      if (test('lamp', tower.tile, dark.lamp)) return true;
      const { attack, range } = towerStats(world, tower);
      const burns = attack.kind === 'slow' && attack.burns !== undefined;
      return burns && test('lava', tower.tile, range);
    }) ||
    (passing && someGlow(world, test))
  );
}

/** The same for mushrooms that are awake, dinos that glow, and places where one has burst. */
function someGlow(world: WorldView, test: Test): boolean {
  const { glowing, lights = [] } = world.level.map.dark ?? {};
  if (
    lights.some(
      ({ kind, at, radius }) => kind === 'mushroom' && isAwake(world, at) && test(kind, at, radius),
    )
  )
    return true;
  if (world.glows.some(({ at, radius }) => test('glow', at, radius))) return true;
  if (!glowing) return false;
  return world.enemies.some((enemy) => {
    const radius = glowing[enemy.def.id];
    return radius !== undefined && test('glow', placeOf(world, enemy), radius);
  });
}

/**
 * Every light of a dark map with these towers on it, and none on one that is not dark. Whoever plans ahead leaves out what is
 * only `passing`.
 */
export function lightsOn(
  world: WorldView,
  towers: readonly Planned[] = world.towers,
  passing = true,
): Lit[] {
  const lights: Lit[] = [];
  const collect: Test = (kind, at, radius) => {
    lights.push({ kind, at, radius });
    return false;
  };
  someLight(world, collect, towers, passing);
  return lights;
}

/**
 * Whether a spot is lit, whoever lights it, or with `strongly` whether a light does that is stronger than a lamp. On a map
 * that is not dark there is light everywhere, but no strong one. Whoever plans ahead leaves out what is only `passing`.
 */
export function isLit(
  world: WorldView,
  spot: Vec2,
  strongly = false,
  towers: readonly Planned[] = world.towers,
  passing = true,
): boolean {
  if (!world.level.map.dark) return !strongly;
  const reaches: Test = (kind, at, radius) => shows({ kind, at, radius }, spot, strongly);
  return someLight(world, reaches, towers, passing);
}

/** Whether a light reaches a spot, or with `strongly` whether it also is stronger than a lamp. */
export function shows({ kind, at, radius }: Lit, { x, y }: Vec2, strongly = false): boolean {
  return (kind !== 'lamp' || !strongly) && (at.x - x) ** 2 + (at.y - y) ** 2 <= radius ** 2;
}

/** Whether a light stands on a tile, so that no tower can. */
export function hasLight({ dark }: Pick<MapDef, 'dark'>, { x, y }: Vec2): boolean {
  return dark?.lights.some(({ at }) => at.x === x && at.y === y) ?? false;
}

/** Tiles of road between two spots. */
const SPOT_GAP = 0.4;

/**
 * Spots along the road that are in range of a tower on a dark map, and whether it works there. One that aims needs them
 * lit, also by its own lamp. What pours tar or lava does not.
 */
export function roadInRange(world: WorldView, tower: Planned): { at: Vec2; works: boolean }[] {
  const { map } = world.level;
  if (!map.dark) return [];
  const { attack, range } = towerStats(world, tower);
  const towers = [...world.towers, tower];
  const count = Math.floor(pathLength(map.path) / SPOT_GAP) + 1;
  return Array.from({ length: count }, (_, i) => pointAt(map.path, i * SPOT_GAP))
    .filter(({ x, y }) => (x - tower.tile.x) ** 2 + (y - tower.tile.y) ** 2 <= range ** 2)
    .map(({ x, y }) => ({
      at: { x, y },
      works: attack.kind === 'slow' || isLit(world, { x, y }, false, towers, false),
    }));
}
