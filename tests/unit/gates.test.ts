import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { worlds } from '../../src/data/worlds';
import { gates, gatesOf, openWorlds, type Stage } from '../../src/gates';
import { Progress, type Store } from '../../src/progress';
import type { RegionDef } from '../../src/sim/types';

const at = { x: 0, y: 0 };
const worldOf = (id: string): RegionDef => ({
  id,
  name: id,
  theme: 'plain',
  home: at,
  goesOn: [at, at],
  places: [1, 2].map((n) => ({ level: { ...valleyLevel, id: `${id}-${n}` }, at, via: [] })),
});
const [here, there, beyond] = [worldOf('here'), worldOf('there'), worldOf('beyond')];
const all = [here, there, beyond];
const idsIn = (isBeta: boolean, stages: Readonly<Record<string, Stage>>) =>
  openWorlds(all, gatesOf(isBeta, stages)).map(({ id }) => id);

describe('gates', () => {
  it('are there for every world, with the first one released', () => {
    for (const { id } of worlds) expect(gates).toHaveProperty(id);
    expect(gates[worlds[0]?.id ?? '']).toBe('released');
  });

  it('keep what is not released, or has no gate, out of the game but not out of the beta', () => {
    const stages = { here: 'released', there: 'beta' } as const;
    expect(['here', 'there', 'beyond'].map(gatesOf(false, stages))).toEqual([true, false, false]);
    expect(['here', 'there', 'beyond'].map(gatesOf(true, stages))).toEqual([true, true, true]);
  });

  it('end the road at the first world that is closed', () => {
    const stages = { here: 'released', there: 'beta', beyond: 'released' } as const;
    expect(idsIn(false, stages)).toEqual(['here']);
    expect(idsIn(true, stages)).toEqual(['here', 'there', 'beyond']);
    expect(idsIn(false, { ...stages, there: 'released' })).toEqual(['here', 'there', 'beyond']);
    const [last] = openWorlds(all, gatesOf(false, stages));
    expect(last).not.toHaveProperty('goesOn');
    expect(last?.places).toBe(here.places);
  });

  it('leave no way to a closed world, even for someone who has won everything', () => {
    const open = openWorlds(all, gatesOf(false, { here: 'released' }));
    const items = new Map<string, string>();
    const store: Store = {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
    };
    const progress = new Progress(() => store);
    for (const { places } of all) for (const { level } of places) progress.finish(level);
    const [world] = open;
    expect(world && progress.statesOf(open, world)).toEqual(['won', 'won']);
  });
});

describe('progress in the beta', () => {
  it('is not needed to open a world or a level, and does not count in the game', () => {
    const items = new Map<string, string>();
    const store: Store = {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
    };
    const beta = new Progress(() => store, { isBeta: true });
    expect(beta.isOpen(all, beyond)).toBe(true);
    expect(beta.statesOf(all, beyond)).toEqual(['next', 'open']);
    for (const { level } of here.places) beta.finish(level);
    beta.greeted(here);

    const game = new Progress(() => store);
    expect(game.statesOf(all, here)).toEqual(['next', 'locked', 'locked']);
    expect(game.shouldGreet(here)).toBe(true);
    const [first] = here.places;
    if (first) game.finish(first.level);
    beta.startOver(here);
    expect(new Progress(() => store).statesOf(all, here)).toEqual(['won', 'next', 'locked']);
  });
});
