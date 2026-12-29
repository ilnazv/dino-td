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
  it('has Pachyrhinosaurus in front of Dimetrodon nearly all the way, mostly close enough to catch spears', () => {
    const calm = { ...level, startingLives: 100_000 };
    let [all, caught] = [0, 0];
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
      // Each dino has a pace of its own, so a quick one can pass the last shield just before the village.
      expect(led / steps, `wave ${i + 1}`).toBeGreaterThan(0.95);
      // Wave 3 only shows both kinds. From wave 5 on they walk as a group.
      if (i >= 4) [all, caught] = [all + steps, caught + guarded];
    }
    expect(caught / all).toBeGreaterThan(0.5);
  });

  it('is won by mixes of towers, and not by spears alone', { timeout: 120_000 }, () => {
    const winsAlways = (name: string) => {
      const plan = [...singleKindPlans, ...mixedPlans].find((each) => each.name === name);
      if (!plan) throw new Error('No such plan');
      return seeds.every((seed) => play(level, plan, seed).won);
    };
    expect(winsAlways('spears and catapults in turn')).toBe(true);
    expect(winsAlways('all three, little tar')).toBe(true);
    expect(winsAlways('spear throwers only')).toBe(false);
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
