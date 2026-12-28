import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { rankTiles } from '../../scripts/balance/tiles';
import { pachycephalosaurus, raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { createWorld } from '../../src/sim/world';

const [, , poisonSpears] = spearThrower.upgrades;
/** Only its poison counts here. */
const poison: TowerDef = { ...poisonSpears, attack: { ...poisonSpears.attack, damage: 0 } };
const world = createWorld(valleyLevel, 1);
const [best] = rankTiles(world, spearThrower);
if (!best) throw new Error('Nowhere to build');
const tile = best.tile;
/** How well some of these towers would do, all on the best tile, as only their range matters. */
const worth = (towers: number, count: number, interval: number) =>
  forecast(
    world,
    Array.from({ length: towers }, () => ({ def: poison, tile })),
    [{ enemy: { ...raptor, health: 1000 }, count, interval, start: 0 }],
  );

describe('the estimate of the experienced player', () => {
  it('knows that a second dose of poison does nothing to a dino that has one', () => {
    expect(worth(1, 5, 1)).toBeGreaterThan(0);
    expect(worth(2, 5, 1)).toBeCloseTo(worth(1, 5, 1));
  });

  it('knows that more towers poison more dinos of a crowd', () => {
    expect(worth(2, 300, 0.01)).toBeGreaterThan(1.5 * worth(1, 300, 0.01));
  });

  it('knows that a dino that charges is harder to hit', () => {
    const { charge: _, ...calm } = pachycephalosaurus;
    const against = (enemy: EnemyDef) =>
      forecast(world, [{ def: catapult, tile }], [{ enemy, count: 9, interval: 1, start: 0 }]);
    expect(against(pachycephalosaurus)).toBeLessThan(0.8 * against(calm));
  });
});
