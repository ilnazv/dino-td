import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { mixedPlans, singleKindPlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { emberNightLevel as level } from '../../src/data/ashlands';
import { ankylosaurus, dimetrodon, pachyrhinosaurus } from '../../src/data/enemies';
import { bedInWave } from '../../src/sim/eruptions';
import { guardOf } from '../../src/sim/guard';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const seeds = [11, 12, 13];

describe('Ember Night', () => {
  it('has Pachyrhinosaurus in front of Dimetrodon all the way, close enough to catch spears', () => {
    const calm = { ...level, startingLives: 100_000 };
    for (const [i, wave] of level.waves.entries()) {
      if (!wave.some(({ enemy }) => enemy.id === dimetrodon.id)) continue;
      const world = createWorld(
        { ...calm, waves: [wave], eruptions: [], map: { ...level.map, lavaBeds: [] } },
        1,
      );
      applyCommand(world, { type: 'startWave' });
      let [steps, led, guarded] = [0, 0, 0];
      while (world.status === 'wave') {
        stepWorld(world);
        const shields = world.enemies.filter(({ def }) => def.id === pachyrhinosaurus.id);
        for (const fan of world.enemies) {
          if (fan.def.id !== dimetrodon.id || fan.distance < 1) continue;
          steps++;
          // A shield that has just left the road at the village led as well.
          const isAtEnd = fan.distance > world.pathLength - 3;
          if (isAtEnd || shields.some(({ distance }) => distance > fan.distance)) led++;
          if (isAtEnd || guardOf(world, fan, () => true)) guarded++;
        }
      }
      expect(led / steps, `wave ${i + 1}`).toBe(1);
      expect(guarded / steps, `wave ${i + 1}`).toBeGreaterThan(0.9);
    }
  });

  it('is won by a mix of towers, and by no single kind', { timeout: 120_000 }, () => {
    const wins = (plans: typeof mixedPlans) =>
      plans.filter((plan) => seeds.every((seed) => play(level, plan, seed).won));
    expect(wins(mixedPlans).length).toBeGreaterThan(0);
    const alone = singleKindPlans.filter((plan) =>
      seeds.some((seed) => play(level, plan, seed).won),
    );
    expect(alone.map(({ name }) => name)).toEqual([]);
  });

  it('has one bed, which is rock again before the last wave', () => {
    const states = level.waves.map((_, i) => bedInWave(level, 0, i + 1));
    expect(level.map.lavaBeds).toHaveLength(1);
    expect(states.slice(4)).toEqual(['glows', 'lava', 'lava', 'rock', 'rock', 'rock']);
  });

  it('never brings too many dinos at once, and no more than two Ankylosaurus', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
    const clubs = level.waves
      .map((wave) => wave.filter(({ enemy }) => enemy.id === ankylosaurus.id))
      .filter((wave) => wave.length > 0);
    expect(Math.max(...clubs.map((wave) => mostAtOnce(level, wave)))).toBeLessThanOrEqual(2);
  });
});
