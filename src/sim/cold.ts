import type { Attack, ColdDef, MapDef, TowerDef, Vec2, WarmthDef } from './types';
import type { WorldView } from './worldView';

/** What is needed to tell cold tiles from warm ones. */
type Ground = Pick<WorldView, 'level' | 'towers'>;

/** The fire or the spring on this tile of a map. */
export function warmthAt({ cold }: MapDef, { x, y }: Vec2): WarmthDef | undefined {
  return cold?.warmth.find(({ tile }) => tile.x === x && tile.y === y);
}

/** The tiles that warm the 8 around them: those with a fire, a spring or a tower with lava. None where it is never cold. */
export function warmPlaces({ level, towers }: Ground): readonly Vec2[] {
  const { cold } = level.map;
  if (!cold) return [];
  const lava = towers.filter(({ def: { attack } }) => attack.kind === 'slow' && attack.burns);
  return [...cold.warmth, ...lava].map(({ tile }) => tile);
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
