import { describe, expect, it } from 'vitest';
import { levelsAtFirst } from '../../scripts/balance/levels';
import { play } from '../../scripts/balance/play';
import { playAs, playerNames } from '../../scripts/balance/players';
import { nextUpgrades, place, rankObjects, rankTiles } from '../../scripts/balance/tiles';
import { levels, valleyLevel, waterholeLevel } from '../../src/data/levels';
import { catapult } from '../../src/data/towers';
import { formsOf } from '../../src/sim/forms';
import { tilesOf } from '../../src/sim/obstacles';
import { canBuild, createWorld } from '../../src/sim/world';

const [bigBoulder, stoneNet] = catapult.upgrades;
const allUpgrades = valleyLevel.towers.flatMap((def) =>
  formsOf(def)
    .slice(1)
    .map(({ id }) => id),
);
const level = { ...valleyLevel, startingMoney: 1000 };

describe('a building plan', () => {
  it('buys the upgrades it names, and builds on when no tower can get one', () => {
    const plan = { name: '', buy: ['stoneNet', 'catapult', 'stoneNet', 'catapult', 'bigBoulder'] };
    const { upgrades, towers } = play(level, plan, 1);
    // The first one has to wait until there is a catapult.
    expect(upgrades.slice(0, 3)).toEqual(['stoneNet', 'bigBoulder', 'stoneNet']);
    expect(towers).toBeGreaterThan(2);
  });

  it('ends when all it names are upgrades that no tower can get', () => {
    expect(play(level, { name: '', buy: ['stoneNet'] }, 1)).toMatchObject({
      towers: 0,
      upgrades: [],
      won: false,
    });
  });
});

describe('simulated players', () => {
  // The expert tries out many ideas, which takes seconds on a busy computer.
  it.each(playerNames)(
    'the %s buys upgrades and still builds towers',
    (name) => {
      const games = [1, 2, 3].map((seed) => playAs(name, level, seed));
      const upgrades = games.flatMap((game) => game.upgrades);
      expect(upgrades.length).toBeGreaterThan(0);
      for (const id of upgrades) expect(allUpgrades).toContain(id);
      for (const { towers } of games) expect(towers).toBeGreaterThan(2);
    },
    60_000,
  );
});

describe('the experienced player', () => {
  it('follows the hint of a level, and buys an upgrade it teaches', () => {
    const first = levelsAtFirst.find(({ id }) => id === waterholeLevel.id);
    if (!first) throw new Error('No Waterhole');
    for (const seed of [1, 2, 3]) {
      const { upgrades } = playAs('experienced', first, seed);
      expect(waterholeLevel.teaches?.some((id) => upgrades.includes(id))).toBe(true);
    }
  });
});

describe('where to upgrade', () => {
  it('is the tower that covers most of the path, and only one that can get it', () => {
    const world = createWorld(level, 1);
    expect(nextUpgrades(world)).toEqual([]);
    expect(rankTiles(world, stoneNet)).toEqual([]);

    const best = rankTiles(world, catapult);
    const [good, poor] = [best[0], best.at(-1)];
    if (!good || !poor) throw new Error('Nowhere to build');
    for (const { tile } of [poor, good]) expect(place(world, { def: catapult, tile })).toBe(true);
    expect(nextUpgrades(world)).toEqual(catapult.upgrades);
    expect(rankTiles(world, stoneNet).map(({ tile }) => tile)).toEqual([good.tile, poor.tile]);

    expect(place(world, { def: stoneNet, tile: good.tile })).toBe(true);
    expect(place(world, { def: bigBoulder, tile: good.tile })).toBe(false);
    expect(rankTiles(world, stoneNet).map(({ tile }) => tile)).toEqual([poor.tile]);
  });
});

describe('what to clear', () => {
  it.each(levels)('is at least two objects on good tiles on $name', (def) => {
    const world = createWorld(def, 1);
    const good = rankObjects(world).filter(({ id, score }) => {
      const wavesLeft = world.obstacles.find((object) => object.id === id)?.wavesLeft ?? 0;
      return score * wavesLeft >= 0.8;
    });
    expect(good.length).toBeGreaterThanOrEqual(2);
  });

  it('is nothing that would be done after the last wave has started', () => {
    const world = createWorld(valleyLevel, 1);
    world.wave = valleyLevel.waves.length - 2;
    const works = rankObjects(world).map(
      ({ id }) => world.obstacles.find((object) => object.id === id)?.wavesLeft,
    );
    expect(new Set(works)).toEqual(new Set([1]));
    world.wave++;
    expect(rankObjects(world)).toEqual([]);
  });

  it('gives new tiles to build on', () => {
    const world = createWorld(valleyLevel, 1);
    const [best] = rankObjects(world);
    const object = world.obstacles.find(({ id }) => id === best?.id);
    const [tile] = object ? tilesOf(object) : [];
    if (!best || !tile) throw new Error('Nothing to clear');
    const isOffered = () =>
      rankTiles(world, catapult).some(
        (ranked) => ranked.tile.x === tile.x && ranked.tile.y === tile.y,
      );
    expect(isOffered()).toBe(false);
    world.obstacles = world.obstacles.filter(({ id }) => id !== best.id);
    expect(canBuild(world, catapult.id, tile)).toBe(true);
    expect(isOffered()).toBe(true);
  });

  it('is up to the player: the more skilled, the more they clear', () => {
    const cleared = (name: (typeof playerNames)[number]) =>
      [1, 2, 3, 4, 5].reduce((sum, seed) => sum + playAs(name, level, seed).cleared, 0);
    expect(cleared('beginner')).toBeGreaterThan(0);
    expect(cleared('casual')).toBeGreaterThan(cleared('beginner'));
    expect(cleared('experienced')).toBeGreaterThan(cleared('casual'));
    expect(play(level, { name: '', buy: ['spear', 'catapult'] }, 1).cleared).toBeGreaterThan(3);
  });
});
