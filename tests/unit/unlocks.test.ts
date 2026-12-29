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
import { catapult, towers } from '../../src/data/towers';
import { laterLevels } from '../../src/data/worlds';
import { Progress } from '../../src/progress';
import { formsOf, pathTo } from '../../src/sim/forms';
import { GameSession } from '../../src/sim/session';
import type { LevelDef } from '../../src/sim/types';
import {
  atFirstVisit,
  lockOf,
  newlyTaught,
  taughtUpgrades,
  withLocks,
} from '../../src/sim/unlocks';
import { applyCommand, canUpgrade, createWorld } from '../../src/sim/world';

const [boulder, net] = catapult.upgrades;
const [quake] = boulder.upgrades;
const tile = { x: 6, y: 5 };
/** Two levels of which the second teaches the net of stones and what comes after another branch's first upgrade. */
const first = { ...valleyLevel, id: 'first', name: 'First', startingMoney: 1000 };
const second = { ...first, id: 'second', name: 'Second', teaches: [net.id, quake.id] };
const both = [first, second];

function withCatapult(level: LevelDef) {
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'buildTower', tower: catapult.id, tile });
  return world;
}

describe('an upgrade that a level teaches', () => {
  it('cannot be bought before the level is open, and takes no money', () => {
    const world = withCatapult(withLocks(both, first, (level) => level === first));
    const { money } = world;
    applyCommand(world, { type: 'upgradeTower', id: 1, to: net.id });
    expect(world).toMatchObject({ money, towers: [{ def: { id: catapult.id } }] });
    expect(world.level.locks).toEqual([
      { upgrade: net.id, opensWith: 'First' },
      { upgrade: quake.id, opensWith: 'First' },
    ]);
  });

  it('can be bought once the level is open, also on an earlier level', () => {
    const world = withCatapult(withLocks(both, first, () => true));
    applyCommand(world, { type: 'upgradeTower', id: 1, to: net.id });
    expect(world.towers).toMatchObject([{ def: { id: net.id } }]);
  });

  it('can come second on a branch whose first upgrade is there already', () => {
    for (const isOpen of [false, true]) {
      const world = withCatapult(withLocks(both, first, () => isOpen));
      for (const to of [boulder.id, quake.id])
        applyCommand(world, { type: 'upgradeTower', id: 1, to });
      expect(world.towers).toMatchObject([{ def: { id: isOpen ? quake.id : boulder.id } }]);
    }
  });

  it('leaves the upgrades that no level teaches unlocked', () => {
    const world = withCatapult(withLocks(both, first, () => false));
    const [tower] = world.towers;
    expect(tower && canUpgrade(world, tower, boulder.id)).toBe(true);
  });

  it('is unlocked when a game starts over after the win that opened its level', () => {
    const session = new GameSession(
      withLocks(both, first, () => false),
      1,
    );
    expect(session.world.level.locks).toHaveLength(2);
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

  it('are the upgrades of the level that it opened', () => {
    expect(newlyTaught(both, locked, open)).toBe(second);
  });

  it('is nothing if they were there before, or if nothing opened', () => {
    expect(newlyTaught(both, open, open)).toBeNull();
    expect(newlyTaught(both, locked, locked)).toBeNull();
  });
});

describe('the levels of the game', () => {
  const lockedOn = (level: LevelDef) => level.locks?.map(({ upgrade }) => upgrade);

  it('have nothing locked in later worlds, as players have won the whole jungle', () => {
    const along = levelsAtFirst.slice(levels.length);
    expect(along).toEqual(laterLevels);
    expect(along.flatMap((level) => lockedOn(level) ?? [])).toEqual([]);
  });

  it('unlock two upgrades with each win', () => {
    const ways: Record<string, readonly string[]> = {
      Valley: ['stoneNet', 'tarPool'],
      Horseshoe: ['huntingPair', 'bigBoulder'],
      Switchback: ['harpooner', 'bitterBrew'],
      Stampede: ['poisonSpears', 'boilingLava'],
      Waterhole: ['huntingParty', 'hornetNest'],
      Narrows: ['volcano', 'rockslide'],
      Loop: ['queensPalm', 'tarIdol'],
      Serpent: ['quakeTrebuchet', 'boneBallista'],
      Crossing: ['witchDoctor', 'frogRider'],
    };
    const all = Object.entries(ways).flatMap(([opensWith, upgrades]) =>
      upgrades.map((upgrade) => ({ upgrade, opensWith })),
    );
    levels.forEach((_, won) => {
      expect(levelsAtFirst[won]?.locks).toEqual(all.slice(2 * won));
    });
    const upgrades = towers.flatMap((tower) => formsOf(tower).slice(1));
    expect(all.map(({ upgrade }) => upgrade).sort()).toEqual(upgrades.map(({ id }) => id).sort());
  });

  it.each(levels.slice(1))(
    'are for two different towers on $name, and none before what it grows from',
    (level) => {
      const taught = taughtUpgrades(level);
      const ways = taught.map((def) => pathTo(level.towers, def));
      expect(new Set(ways.map(([tower]) => tower)).size).toBe(2);
      const open = atFirstVisit(levels).find(({ id }) => id === level.id);
      if (!open) throw new Error('No level');
      for (const def of ways.flat()) expect(lockOf(open, def)).toBeUndefined();
    },
  );

  it('have their upgrades unlocked for players who won levels before there were locks', () => {
    const items = new Map([['dino-td.finished-levels', '["valley","horseshoe"]']]);
    const progress = new Progress(() => ({
      getItem: (key) => items.get(key) ?? null,
      setItem: () => {},
    }));
    const level = withLocks(levels, valleyLevel, (one) => progress.isUnlocked(levels, one));
    const locked = lockedOn(level);
    for (const id of ['stoneNet', 'tarPool', 'huntingPair', 'bigBoulder'])
      expect(locked).not.toContain(id);
    for (const id of ['harpooner', 'bitterBrew', 'rockslide', 'frogRider'])
      expect(locked).toContain(id);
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

  it.each(levelsAtFirst)(
    'are played by the simulated players with what is unlocked on $name',
    { timeout: 180_000 },
    (level) => {
      const locked = lockedOn(level) ?? [];
      const bought = [1, 2, 3].flatMap((seed) =>
        (['beginner', 'casual'] as const).flatMap((name) => playAs(name, level, seed).upgrades),
      );
      // The first level has basic towers only.
      expect(bought.length > 0).toBe(level !== levelsAtFirst[0]);
      for (const id of locked) expect(bought).not.toContain(id);
    },
  );
});
