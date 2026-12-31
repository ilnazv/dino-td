import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { mixedPlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { glassRoadLevel as level } from '../../src/data/ashlands';
import { coelophysis, dimetrodon, triceratops } from '../../src/data/enemies';
import type { EnemyDef, WaveDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

/** Places along the long straight, on both sides in turns and spread over its length. */
const places = [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5].map((k, i) => ({
  x: 4 + k,
  y: i % 2 ? 7 : 5,
}));

/** The fewest hornet nests that let nobody of the herd through. */
function nestsFor(herd: WaveDef): number {
  for (let count = 1; count <= places.length; count++) {
    const world = createWorld(
      { ...level, waves: [herd], startingMoney: 99_999, map: { ...level.map, obstacles: [] } },
      1,
    );
    for (const tile of places.slice(0, count)) {
      applyCommand(world, { type: 'buildTower', tower: 'catapult', tile });
      const id = world.towers.at(-1)?.id ?? 0;
      applyCommand(world, { type: 'upgradeTower', id, to: 'hornetNest' });
    }
    expect(world.towers.filter(({ def }) => def.id === 'hornetNest')).toHaveLength(count);
    applyCommand(world, { type: 'startWave' });
    while (world.status === 'wave') stepWorld(world);
    if (world.lives === level.startingLives) return count;
  }
  return Number.POSITIVE_INFINITY;
}

/** Three Triceratops with a pack around them, and perhaps one more dino in their middle. */
const herdWith = (more?: EnemyDef): WaveDef => [
  { enemy: triceratops, count: 3, start: 0, interval: 1 },
  { enemy: coelophysis, count: 12, start: 0.4, interval: 0.15 },
  ...(more ? [{ enemy: more, count: 1, start: 1.4, interval: 1 }] : []),
];

describe('The Glass Road', () => {
  // Stings harm slowly, so healing matters. Harpoons and big boulders need hardly a tower more, which is for the balancing.
  it('needs clearly more hornet nests for a herd with a Dimetrodon than for the same herd without it', () => {
    const { warms: _, ...cold } = dimetrodon;
    const [alone, withCold, withWarm] = [undefined, cold, dimetrodon].map((more) =>
      nestsFor(herdWith(more)),
    );
    expect(withWarm).toBeLessThan(places.length);
    expect(withWarm).toBeGreaterThanOrEqual(1.5 * (alone ?? 0));
    // That is because it heals, and not only because one more dino comes.
    expect(withWarm).toBeGreaterThanOrEqual(1.5 * (withCold ?? 0));
  });

  it('needs at least a quarter more nests to stop the first herd on wave five when its Dimetrodon heals', () => {
    const wave = level.waves[4];
    if (!wave) throw new Error('No fifth wave');
    const { warms: _, ...cold } = dimetrodon;
    const alone = wave.filter(({ enemy }) => enemy.id !== cold.id);
    const unheated = wave.map((group) =>
      group.enemy.id === cold.id ? { ...group, enemy: cold } : group,
    );
    const withWarm = nestsFor(wave);
    expect(withWarm).toBeLessThan(places.length);
    expect(withWarm).toBeGreaterThanOrEqual(1.25 * nestsFor(alone));
    expect(withWarm).toBeGreaterThanOrEqual(1.25 * nestsFor(unheated));
  });

  it('is lost by a plan that would win if Dimetrodon did not heal', { timeout: 180_000 }, () => {
    const plan = mixedPlans.find(({ name }) => name === 'all three in turn');
    if (!plan) throw new Error('No such plan');
    const { warms: _, ...cold } = dimetrodon;
    const waves = level.waves.map((wave) =>
      wave.map((group) => (group.enemy.id === cold.id ? { ...group, enemy: cold } : group)),
    );
    const seeds = [11, 12, 13];
    expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
    expect(seeds.filter((seed) => play({ ...level, waves }, plan, seed).won)).toEqual(seeds);
  });

  it('is one long straight for most of its road', () => {
    const { path } = level.map;
    const [from, to] = [path[2], path[3]];
    expect((to?.x ?? 0) - (from?.x ?? 0)).toBeGreaterThanOrEqual(13);
  });

  it('brings Dimetrodon in all waves but the first, and never too many dinos at once', () => {
    const fans = level.waves.map((wave) => wave.some(({ enemy }) => enemy.id === dimetrodon.id));
    expect(fans).toEqual(level.waves.map((_, i) => i > 0));
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
