import { describe, expect, it } from 'vitest';
import { ashLevels } from '../../src/data/ashlands';
import * as enemyData from '../../src/data/enemies';
import { highlandLevels } from '../../src/data/highlands';
import { hollowLevels } from '../../src/data/hollow';
import * as levelData from '../../src/data/levels';
import * as obstacleData from '../../src/data/obstacles';
import { passLevels } from '../../src/data/pass';
import { jungle } from '../../src/data/regions';
import { riverLevels } from '../../src/data/river';
import * as towerData from '../../src/data/towers';
import { laterLevels } from '../../src/data/worlds';
import { formsOf } from '../../src/sim/forms';
import type { EnemyDef, LevelDef, ObstacleDef, TowerDef } from '../../src/sim/types';

// Every definition a file exports, including any left out of its list.
const definitions = <T>(file: object) =>
  Object.values(file).filter((value) => !Array.isArray(value)) as T[];

const dinos = definitions<EnemyDef>(enemyData);
const towers = definitions<TowerDef>(towerData);
const obstacles = definitions<ObstacleDef>(obstacleData);
const levels = definitions<LevelDef>(levelData);

const repeated = (items: readonly { readonly id: string }[]) =>
  items.map(({ id }) => id).filter((id, i, ids) => ids.indexOf(id) !== i);

describe('ids in the data', () => {
  it.each([
    ['dinos', dinos],
    ['towers and their upgrades', towers.flatMap(formsOf)],
    ['objects', obstacles],
    ['levels', levels],
  ])('are unique among the %s', (_, items) => {
    expect(repeated(items)).toEqual([]);
  });

  it.each(towers.flatMap(({ upgrades = [] }) => upgrades))(
    'name dinos that exist for the branch of the $name',
    ({ branch }) => {
      expect(branch?.name).toBeTruthy();
      expect(branch?.goodAgainst.length).toBeGreaterThan(0);
      for (const id of branch?.goodAgainst ?? [])
        expect(dinos.map((dino) => dino.id)).toContain(id);
    },
  );

  it.each(dinos)('name a branch that is good against the $name', ({ id }) => {
    const branches = towers.flatMap(({ upgrades = [] }) => upgrades.map(({ branch }) => branch));
    expect(branches.some((branch) => branch?.goodAgainst.includes(id))).toBe(true);
  });

  it.each(levels)('are unique among what $name offers', (level) => {
    expect(repeated(level.towers)).toEqual([]);
  });

  // A definition written inside a level could reuse an id without the checks above seeing it.
  it.each(levels)('belong to the listed towers, dinos and objects in $name', (level) => {
    for (const tower of level.towers) expect(towerData.towers).toContain(tower);
    // No level or wave may change a dino, not even its health or reward.
    for (const { enemy } of level.waves.flat()) expect(enemyData.enemies).toContain(enemy);
    for (const { def } of level.map.obstacles ?? []) expect(obstacleData.obstacles).toContain(def);
  });

  it.each(levels)('reward every wave but the last in $name', ({ waves, waveRewards }) => {
    expect(waveRewards).toHaveLength(waves.length - 1);
    for (const reward of waveRewards) expect(reward).toBeGreaterThan(0);
  });

  // See docs/decisions/0007-bosses.md.
  it('bring a boss only in the last wave of the last level of a world, and only one', () => {
    const bosses = [...levels, ...laterLevels].flatMap(({ id, waves }) =>
      waves.flatMap((wave, i) =>
        wave
          .filter(({ enemy }) => enemy.boss)
          .map(({ enemy, count }) => ({ level: id, wave: i + 1, boss: enemy.id, count })),
      ),
    );
    expect(bosses).toEqual([
      { level: jungle.places.at(-1)?.level.id, wave: 10, boss: 'broodMother', count: 1 },
      { level: riverLevels.at(-1)?.id, wave: 10, boss: 'oldSailjaw', count: 1 },
      { level: highlandLevels.at(-1)?.id, wave: 10, boss: 'thunderfoot', count: 1 },
      { level: passLevels.at(-1)?.id, wave: 10, boss: 'winterclaw', count: 1 },
      { level: ashLevels.at(-1)?.id, wave: 10, boss: 'tyrantKing', count: 1 },
      { level: hollowLevels.at(-1)?.id, wave: 10, boss: 'nightwing', count: 1 },
    ]);
  });

  it('include every dino, tower, object and level in the lists', () => {
    expect(obstacleData.obstacles).toEqual(obstacles);
    expect(enemyData.enemies).toEqual(dinos);
    expect(towerData.towers).toEqual(towers);
    expect(levelData.levels).toEqual(levels);
  });
});
