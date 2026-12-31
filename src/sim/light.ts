import { comesAndGoes, shinesNow } from './fireflies';
import { pathLength, pointAt, tileKey } from './path';
import { placeOf } from './shortcut';
import { burns, towerStats } from './stats';
import type { LightDef, MapDef, TowerDef, Vec2 } from './types';
import type { WorldView } from './worldView';

/** A round place that something lights up. */
export interface Lit {
  readonly at: Vec2;
  /** Tiles that it reaches. */
  readonly radius: number;
  /** All but lamps show even dinos that hide. */
  readonly kind: LightDef['kind'] | 'lamp' | 'glow';
  /** For a glow that moves with a dino. */
  readonly enemy?: number;
}

/** A tower that stands on the map, or one that is only thought of, to see what its light would add. */
export interface Planned {
  readonly def: TowerDef;
  readonly tile: Vec2;
}

type Test = (kind: Lit['kind'], at: Vec2, radius: number, enemy?: number) => boolean;

export function isFire(kind: Lit['kind']): boolean {
  return kind === 'campfire' || kind === 'lava';
}

/** A moving light keeps its turn even as it walks past other lights. */
export function lightKey(at: Vec2, enemy?: number): string {
  return enemy === undefined ? tileKey(at) : String(enemy);
}

/** Lights added after the wingbeat wait for the last ones. */
export function isOut({ blackout, waveStep }: WorldView, at: Vec2, enemy?: number): boolean {
  return !!blackout && waveStep < (blackout.returns[lightKey(at, enemy)] ?? blackout.ends);
}

/**
 * Whether `test` is true for a light of a dark map: one that stands on it, the lamp of a tower, or lava, and if `passing`
 * also what glows for a while. Towers ask this for every dino in every step, so it makes no list.
 */
function someLight(
  world: WorldView,
  reaches: Test,
  towers: readonly Planned[],
  passing: boolean,
): boolean {
  const { dark } = world.level.map;
  if (!dark) return false;
  const test: Test = world.blackout
    ? (kind, at, radius, enemy) =>
        (isFire(kind) || !isOut(world, at, enemy)) && reaches(kind, at, radius, enemy)
    : reaches;
  return (
    dark.lights.some((each) => !comesAndGoes(each) && test(each.kind, each.at, each.radius)) ||
    towers.some((tower) => {
      if (test('lamp', tower.tile, dark.lamp)) return true;
      return burns(tower.def) && test('lava', tower.tile, towerStats(world, tower).range);
    }) ||
    (passing && someGlow(world, test))
  );
}

/** The same for mushrooms that are awake, fireflies, dinos that glow, and places where one has burst. */
function someGlow(world: WorldView, test: Test): boolean {
  const { glowing, lights = [] } = world.level.map.dark ?? {};
  if (
    lights.some(
      (each) =>
        comesAndGoes(each) && shinesNow(world, each) && test(each.kind, each.at, each.radius),
    )
  )
    return true;
  if (world.glows.some(({ at, radius }) => test('glow', at, radius))) return true;
  if (!glowing) return false;
  return world.enemies.some((enemy) => {
    const radius = glowing[enemy.def.id];
    return radius !== undefined && test('glow', placeOf(world, enemy), radius, enemy.id);
  });
}

/** Every light of a dark map with these towers on it, and none on one that is not dark. */
export function lightsOn(world: WorldView, towers: readonly Planned[] = world.towers): Lit[] {
  const lights: Lit[] = [];
  const collect: Test = (kind, at, radius, enemy) => {
    lights.push({ kind, at, radius, enemy });
    return false;
  };
  someLight(world, collect, towers, true);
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
  const reaches: Test = (kind, { x, y }, radius) =>
    (kind !== 'lamp' || !strongly) && (x - spot.x) ** 2 + (y - spot.y) ** 2 <= radius ** 2;
  return someLight(world, reaches, towers, passing);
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
