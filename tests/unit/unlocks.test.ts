import { describe, expect, it } from 'vitest';
import { levelsAtFirst } from '../../scripts/balance/levels';
import { playAs } from '../../scripts/balance/players';
import {
  crossingLevel,
  levels,
  loopLevel,
  narrowsLevel,
  serpentLevel,
  spiralLevel,
  stampedeLevel,
  valleyLevel,
  waterholeLevel,
} from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { catapult } from '../../src/data/towers';
import { Progress } from '../../src/progress';
import { GameSession } from '../../src/sim/session';
import type { LevelDef } from '../../src/sim/types';
import { newlyTaught, withLocks } from '../../src/sim/unlocks';
import { applyCommand, canUpgrade, createWorld } from '../../src/sim/world';

const [boulder, net] = catapult.upgrades;
const tile = { x: 6, y: 5 };
/** Two levels of which the second teaches the net of stones. */
const first = { ...valleyLevel, id: 'first', name: 'First', startingMoney: 1000 };
const second = { ...first, id: 'second', name: 'Second', teaches: net.id };
const both = [first, second];

function withCatapult(level: LevelDef) {
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'buildTower', tower: catapult.id, tile });
  return world;
}

describe('a branch that a level teaches', () => {
  it('cannot be bought before the level is open, and takes no money', () => {
    const world = withCatapult(withLocks(both, first, (level) => level === first));
    const { money } = world;
    applyCommand(world, { type: 'upgradeTower', id: 1, to: net.id });
    expect(world).toMatchObject({ money, towers: [{ def: { id: catapult.id } }] });
    expect(world.level.locks).toEqual([{ upgrade: net.id, opensWith: 'First' }]);
  });

  it('can be bought once the level is open, also on an earlier level', () => {
    const world = withCatapult(withLocks(both, first, () => true));
    applyCommand(world, { type: 'upgradeTower', id: 1, to: net.id });
    expect(world.towers).toMatchObject([{ def: { id: net.id } }]);
  });

  it('leaves the branches that no level teaches unlocked', () => {
    const world = withCatapult(withLocks(both, first, () => false));
    const [tower] = world.towers;
    expect(tower && canUpgrade(world, tower, boulder.id)).toBe(true);
  });

  it('is unlocked when a game starts over after the win that opened its level', () => {
    const session = new GameSession(
      withLocks(both, first, () => false),
      1,
    );
    expect(session.world.level.locks).toHaveLength(1);
    session.restart(
      2,
      withLocks(both, first, () => true),
    );
    expect(session.world.level.locks).toEqual([]);
    session.restart(3);
    expect(session.world.level.locks).toEqual([]);
  });
});

describe('what a win unlocked', () => {
  const locked = withLocks(both, first, (level) => level === first);
  const open = withLocks(both, first, () => true);

  it('is the branch of the level that it opened', () => {
    expect(newlyTaught(both, locked, open)).toBe(second);
  });

  it('is nothing if the branch was there before, or if nothing opened', () => {
    expect(newlyTaught(both, open, open)).toBeNull();
    expect(newlyTaught(both, locked, locked)).toBeNull();
  });
});

describe('the levels of the game', () => {
  const lockedOn = (level: LevelDef) => level.locks?.map(({ upgrade }) => upgrade);

  it('have nothing locked along the river, as players have won the whole jungle', () => {
    const along = levelsAtFirst.slice(levels.length);
    expect(along).toEqual(riverLevels);
    expect(along.flatMap((level) => lockedOn(level) ?? [])).toEqual([]);
  });

  it('unlock Stone rain, Deep tar, Harpoons, Poison frogs, Hunting party, Lava, Hornets, Giant boulders and then Witch’s brew', () => {
    expect(levelsAtFirst.slice(0, levels.length).map(lockedOn)).toEqual([
      [
        'stoneNet',
        'tarPool',
        'harpooner',
        'poisonSpears',
        'huntingPair',
        'boilingLava',
        'hornetNest',
        'bigBoulder',
        'bitterBrew',
      ],
      [
        'tarPool',
        'harpooner',
        'poisonSpears',
        'huntingPair',
        'boilingLava',
        'hornetNest',
        'bigBoulder',
        'bitterBrew',
      ],
      [
        'harpooner',
        'poisonSpears',
        'huntingPair',
        'boilingLava',
        'hornetNest',
        'bigBoulder',
        'bitterBrew',
      ],
      ['poisonSpears', 'huntingPair', 'boilingLava', 'hornetNest', 'bigBoulder', 'bitterBrew'],
      ['huntingPair', 'boilingLava', 'hornetNest', 'bigBoulder', 'bitterBrew'],
      ['boilingLava', 'hornetNest', 'bigBoulder', 'bitterBrew'],
      ['hornetNest', 'bigBoulder', 'bitterBrew'],
      ['bigBoulder', 'bitterBrew'],
      ['bitterBrew'],
      [],
    ]);
    expect(levelsAtFirst[0].locks?.map(({ opensWith }) => opensWith)).toEqual([
      'Valley',
      'Horseshoe',
      'Switchback',
      'Stampede',
      'Waterhole',
      'Narrows',
      'Loop',
      'Serpent',
      'Crossing',
    ]);
  });

  it('have their branches unlocked for players who won levels before there were locks', () => {
    const items = new Map([['dino-td.finished-levels', '["valley","horseshoe"]']]);
    const progress = new Progress(() => ({
      getItem: (key) => items.get(key) ?? null,
      setItem: () => {},
    }));
    const level = withLocks(levels, valleyLevel, (one) => progress.isUnlocked(levels, one));
    expect(lockedOn(level)).toEqual([
      'harpooner',
      'poisonSpears',
      'huntingPair',
      'boilingLava',
      'hornetNest',
      'bigBoulder',
      'bitterBrew',
    ]);
  });

  it('stay open for players who won them before a level was added in front', () => {
    const items = new Map([
      ['dino-td.finished-levels', '["valley","horseshoe","switchback","crossing"]'],
    ]);
    const progress = new Progress(() => ({
      getItem: (key) => items.get(key) ?? null,
      setItem: () => {},
    }));
    expect(progress.stateOf(levels, stampedeLevel)).toBe('next');
    expect(progress.stateOf(levels, waterholeLevel)).toBe('locked');
    expect(progress.stateOf(levels, narrowsLevel)).toBe('locked');
    expect(progress.stateOf(levels, loopLevel)).toBe('locked');
    expect(progress.stateOf(levels, serpentLevel)).toBe('locked');
    expect(progress.stateOf(levels, crossingLevel)).toBe('won');
    expect(progress.stateOf(levels, spiralLevel)).toBe('open');
  });

  it('are played by the simulated players with what is unlocked', { timeout: 60_000 }, () => {
    for (const level of levelsAtFirst) {
      const locked = lockedOn(level) ?? [];
      const seeds = [1, 2, 3];
      const bought = seeds.flatMap((seed) =>
        (['beginner', 'casual'] as const).flatMap((name) => playAs(name, level, seed).upgrades),
      );
      // The first level has basic towers only.
      expect(bought.length > 0).toBe(level !== levelsAtFirst[0]);
      for (const id of locked) expect(bought).not.toContain(id);
    }
  });
});
