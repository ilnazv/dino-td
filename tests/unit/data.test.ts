import { describe, expect, it } from 'vitest';
import * as enemyData from '../../src/data/enemies';
import * as levelData from '../../src/data/levels';
import * as towerData from '../../src/data/towers';
import type { EnemyDef, LevelDef, TowerDef } from '../../src/sim/types';

// Every definition a file exports, including any left out of its list.
const definitions = <T>(file: object) =>
  Object.values(file).filter((value) => !Array.isArray(value)) as T[];

const dinos = definitions<EnemyDef>(enemyData);
const towers = definitions<TowerDef>(towerData);
const levels = definitions<LevelDef>(levelData);

const repeated = (items: readonly { readonly id: string }[]) =>
  items.map(({ id }) => id).filter((id, i, ids) => ids.indexOf(id) !== i);

describe('ids in the data', () => {
  it.each([
    ['dinos', dinos],
    ['towers', towers],
    ['levels', levels],
  ])('are unique among the %s', (_, items) => {
    expect(repeated(items)).toEqual([]);
  });

  it.each(levels)('are unique among what $name offers', (level) => {
    expect(repeated(level.towers)).toEqual([]);
  });

  // A definition written inside a level could reuse an id without the checks above seeing it.
  it.each(levels)('belong to the listed towers and dinos in $name', (level) => {
    for (const tower of level.towers) expect(towerData.towers).toContain(tower);
    for (const { enemy } of level.waves.flat()) expect(enemyData.enemies).toContain(enemy);
  });

  it('include every dino, tower and level in the lists', () => {
    expect(enemyData.enemies).toEqual(dinos);
    expect(towerData.towers).toEqual(towers);
    expect(levelData.levels).toEqual(levels);
  });
});
