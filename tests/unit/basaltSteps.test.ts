import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { mixedPlans, upgradePlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { isByLava, rankTiles } from '../../scripts/balance/tiles';
import { basaltStepsLevel as level } from '../../src/data/ashlands';
import { catapult } from '../../src/data/towers';
import { bedAt, sideTracksOf } from '../../src/sim/eruptions';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const seeds = [11, 12, 13, 14, 15];

describe('Basalt Steps', () => {
  it('has a side track that is shorter than the bend it leaves out', () => {
    const [track] = sideTracksOf(level.map);
    expect(track?.length).toBeLessThan(0.5 * ((track?.returns ?? 0) - (track?.leaves ?? 0)));
  });

  const winsOf = (plan: Plan, offLava: boolean) =>
    seeds.filter((seed) => play(level, { ...plan, offLava }, seed).won);

  // Not every plan needs these places. Those that buy strong upgrades win on other ground too.
  it('is won by a plan with hornet nests on the black rock and by the side track, and lost by it without them', {
    timeout: 120_000,
  }, () => {
    const plan = upgradePlans.find(({ name }) => name === 'all three, hornet nests');
    if (!plan) throw new Error('No such plan');
    expect(winsOf(plan, false)).toEqual(seeds);
    expect(winsOf(plan, true)).toEqual([]);
  });

  it('is won more often there by the plans without upgrades, all together', {
    timeout: 120_000,
  }, () => {
    const all = (offLava: boolean) => mixedPlans.flatMap((plan) => winsOf(plan, offLava)).length;
    expect(all(false)).toBeGreaterThan(1.3 * all(true));
  });

  it('has its best place for a catapult on the black rock, once the bed has cooled', () => {
    const world = createWorld({ ...level, startingLives: 1000 }, 1);
    const bestNow = () => rankTiles(world, catapult)[0]?.tile ?? { x: -1, y: -1 };
    expect(bedAt(level.map, bestNow())).toBeNull();
    const rock = (level.eruptions?.[0] ?? 0) + 2;
    applyCommand(world, { type: 'startWave' });
    while (world.wave < rock) stepWorld(world);
    expect(bedAt(level.map, bestNow())).toBe(0);
  });

  it('can be played by a plan that keeps off these places', () => {
    const world = createWorld(level, 1);
    const all = rankTiles(world, catapult).map(({ tile }) => tile);
    const off = rankTiles(world, catapult, { offLava: true }).map(({ tile }) => tile);
    expect(all.some((tile) => isByLava(level.map, tile))).toBe(true);
    expect(off.some((tile) => isByLava(level.map, tile))).toBe(false);
    expect(off.length).toBeGreaterThan(20);
  });

  it('never brings too many dinos at once', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
