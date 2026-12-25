import type { TowerDef } from './types';

/** A tower and everything it can be turned into, one upgrade after another. */
export function formsOf(tower: TowerDef): readonly TowerDef[] {
  return [tower, ...(tower.upgrades ?? []).flatMap(formsOf)];
}
