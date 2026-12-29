import { describe, expect, it } from 'vitest';
import { type Plan, play } from '../../scripts/balance/play';
import { playAs, playerNames } from '../../scripts/balance/players';
import { rankTiles } from '../../scripts/balance/tiles';
import { ledgesOn } from '../../src/data/ledges';
import { spearThrower } from '../../src/data/towers';
import { ledgeTrial } from '../../src/data/trials';
import { ledgeAt } from '../../src/sim/ledges';
import type { LevelDef, Vec2 } from '../../src/sim/types';
import { createWorld } from '../../src/sim/world';

const { map } = ledgeTrial;
/** With money that has to be used well, and only the first waves. */
const level: LevelDef = { ...ledgeTrial, startingMoney: 120, waves: ledgeTrial.waves.slice(0, 4) };
const withLedges = (...tiles: readonly Vec2[]): LevelDef => ({
  ...level,
  map: { ...map, ledges: ledgesOn(...tiles) },
});
const best = (on: LevelDef, later: number) =>
  rankTiles(createWorld(on, 1), spearThrower, { later })[0]?.tile ?? { x: -1, y: -1 };
const plan: Plan = { name: 'spears', buy: ['spear', 'spear', 'huntingPair', 'huntingPair'] };

describe('a simulated player', { timeout: 180_000 }, () => {
  it('builds on a ledge only where that is worth its price', () => {
    // In the bend it covers a lot of road, and far off none that the ground next to the road does not.
    const [bend, faraway] = [
      { x: 6, y: 4 },
      { x: 11, y: 2 },
    ];
    expect(best(withLedges(bend), 200)).toEqual(bend);
    expect(best(withLedges(faraway), 200)).not.toEqual(faraway);
  });

  it('minds the price less, the more upgrades the tower is to get', () => {
    const on = withLedges({ x: 6, y: 4 });
    const lead = (later: number) => {
      const ranked = rankTiles(createWorld(on, 1), spearThrower, { later });
      const scoreOf = (isLedge: boolean) =>
        ranked.find(({ tile }) => Boolean(ledgeAt(on.map, tile)) === isLedge)?.score ?? 0;
      return scoreOf(true) / scoreOf(false);
    };
    expect(lead(300)).toBeGreaterThan(lead(0));
    expect(lead(300)).toBeLessThan(1.5 * lead(0) + 1e-9);
  });

  it('with a fixed plan saves for a ledge, unless the plan keeps off them', () => {
    const on = withLedges({ x: 6, y: 4 });
    expect(play(on, plan, 1).onLedges).toBe(1);
    expect(play(on, { ...plan, offLedges: true }, 1).onLedges).toBe(0);
  });

  it('spends no more than the share of its money that it may, with ledges too', () => {
    const on = withLedges({ x: 6, y: 4 });
    // 33% of 120 pays for one spear thrower on the rock, for 38, and 30% does not.
    const once = { ...on, waves: on.waves.slice(0, 1) };
    expect(play(once, plan, 1, 0.33)).toMatchObject({ towers: 1, onLedges: 1 });
    expect(play(once, plan, 1, 0.3).onLedges).toBe(0);
  });

  it.each(playerNames)('%s can play a map with ledges, and tells how many it used', (name) => {
    const game = playAs(name, level, 2);
    expect(game.waves.length).toBeGreaterThan(0);
    expect(game.onLedges).toBeLessThanOrEqual(game.towers);
    expect(playAs(name, { ...level, map: { ...map, ledges: undefined } }, 2).onLedges).toBe(0);
  });

  it('who is experienced uses the ledges in the bend', () => {
    const on = withLedges({ x: 6, y: 4 }, { x: 6, y: 5 }, { x: 4, y: 5 });
    expect(playAs('experienced', on, 1).onLedges).toBeGreaterThan(0);
  });
});
