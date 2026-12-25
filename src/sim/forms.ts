import type { TowerDef } from './types';

/** A tower and everything it can be turned into, one upgrade after another. */
export function formsOf(tower: TowerDef): readonly TowerDef[] {
  return [tower, ...(tower.upgrades ?? []).flatMap(formsOf)];
}

/** The way from one of these towers to what it was turned into: both of them and what came between. */
export function pathTo(towers: readonly TowerDef[], def: TowerDef): readonly TowerDef[] {
  for (const tower of towers) {
    if (tower === def) return [tower];
    const rest = pathTo(tower.upgrades ?? [], def);
    if (rest.length > 0) return [tower, ...rest];
  }
  return [];
}
