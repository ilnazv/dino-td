import { obstacleAt } from './obstacles';
import type { Attack, ColdDef, TowerDef, Vec2, WarmthDef } from './types';
import type { WorldView } from './worldView';

/** What is needed to tell cold tiles from warm ones. */
type Ground = Pick<WorldView, 'level' | 'towers' | 'obstacles'>;

/** Everything that burns or is hot now: the fires and springs of the map, and the burned-out fires that the crew has lit. */
export function warmthOn(world: Pick<Ground, 'level' | 'obstacles'>): readonly WarmthDef[] {
  const { cold, obstacles = [] } = world.level.map;
  if (!cold) return [];
  const lit = obstacles.filter(({ def, tile }) => def.lights && !obstacleAt(world, tile));
  if (lit.length === 0) return cold.warmth;
  return [...cold.warmth, ...lit.map(({ tile }): WarmthDef => ({ kind: 'fire', tile }))];
}

/** The fire or the spring on this tile. */
export function warmthAt(
  world: Pick<Ground, 'level' | 'obstacles'>,
  { x, y }: Vec2,
): WarmthDef | undefined {
  return warmthOn(world).find(({ tile }) => tile.x === x && tile.y === y);
}

/** The tiles that warm the 8 around them: those with a fire, a spring or a tower with lava. None where it is never cold. */
export function warmPlaces(world: Ground): readonly Vec2[] {
  const { level, towers } = world;
  if (!level.map.cold) return [];
  const lava = towers.filter(({ def: { attack } }) => attack.kind === 'slow' && attack.burns);
  return [...warmthOn(world), ...lava].map(({ tile }) => tile);
}

/** The cold on this tile, or null where it is warm. */
export function coldAt(ground: Ground, { x, y }: Vec2): ColdDef | null {
  const { cold } = ground.level.map;
  const isWarm = () =>
    warmPlaces(ground).some((tile) => Math.abs(tile.x - x) <= 1 && Math.abs(tile.y - y) <= 1);
  return cold && !isWarm() ? cold : null;
}

/** Whether the cold can slow a tower. The pot of one that slows dinos stands on its own fire. */
export const feelsCold = ({ attack }: Pick<TowerDef, 'attack'>): boolean => attack.kind !== 'slow';

/** An attack with more time between two shots. */
export function chilled(attack: Attack, { longerPercent }: ColdDef): Attack {
  if (attack.kind === 'slow') return attack;
  return { ...attack, shotsPerSecond: attack.shotsPerSecond / (1 + longerPercent / 100) };
}
