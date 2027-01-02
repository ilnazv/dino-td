import { describe, expect, it } from 'vitest';
import { boneVillage, theHollowWithVillage } from '../../src/data/hollow';
import { levels } from '../../src/data/levels';
import { tryouts } from '../../src/data/tryouts';
import { laterLevels, worlds } from '../../src/data/worlds';
import type { LevelDef } from '../../src/sim/types';

const isLevel = (it: unknown): it is LevelDef =>
  typeof it === 'object' && it !== null && 'waves' in it && 'map' in it;

describe('the beta', () => {
  it('can reach every level on a map or by its address after winning the Roost', () => {
    const files = import.meta.glob<Record<string, unknown>>('../../src/data/*.ts', { eager: true });
    const all = Object.values(files).flatMap((file) => Object.values(file).flat().filter(isLevel));
    const onMaps = worlds.flatMap(({ places }) => places.map(({ level }) => level));
    const startable = new Set([...onMaps, ...tryouts]);
    expect(startable.has(boneVillage)).toBe(false);
    expect(theHollowWithVillage.places.at(-1)?.level).toBe(boneVillage);
    for (const { level } of theHollowWithVillage.places) startable.add(level);
    expect(all.length).toBeGreaterThan(levels.length);
    expect(all.filter((level) => !startable.has(level)).map(({ id }) => id)).toEqual([]);
  });

  it('gives each level an address of its own', () => {
    const ids = [...levels, ...laterLevels, boneVillage, ...tryouts].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
