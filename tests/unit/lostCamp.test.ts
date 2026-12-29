import { describe, expect, it } from 'vitest';
import { type Plan, play } from '../../scripts/balance/play';
import { sinosauropteryx } from '../../src/data/enemies';
import { firePit } from '../../src/data/obstacles';
import { passLevels } from '../../src/data/pass';
import { warmPlaces } from '../../src/sim/cold';
import type { MapDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'lost-camp');
if (!level) throw new Error('Lost Camp is missing');

describe('Lost Camp', () => {
  it('has four burned-out fires and no warm ground at the start', () => {
    expect(level.map.obstacles?.filter(({ def }) => def === firePit)).toHaveLength(4);
    expect(warmPlaces(createWorld(level, 1))).toEqual([]);
  });

  it('brings Sinosauropteryx in crowds that huddle', () => {
    const waves = level.waves.filter((wave) => wave.some(({ enemy }) => enemy === sinosauropteryx));
    expect(waves.length).toBeGreaterThan(4);
    for (const wave of waves) {
      const world = createWorld({ ...level, waves: [wave], startingLives: 1000 }, 1);
      applyCommand(world, { type: 'startWave' });
      const [came, huddled] = [new Set<number>(), new Set<number>()];
      while (world.status === 'wave') {
        stepWorld(world);
        for (const { id, def, huddled: isHuddled } of world.enemies) {
          if (def !== sinosauropteryx) continue;
          came.add(id);
          if (isHuddled) huddled.add(id);
        }
        // More at once would be too many to draw.
        expect(world.enemies.length).toBeLessThanOrEqual(60);
      }
      // One that is a little faster can run ahead of its crowd.
      expect(huddled.size).toBeGreaterThanOrEqual(0.75 * came.size);
    }
  });

  it('is much easier for simulated players who have fires to light', () => {
    const plan: Plan = { name: 'spears and catapults', buy: ['spear', 'catapult'] };
    const obstacles = level.map.obstacles?.filter(({ def }) => def !== firePit) ?? [];
    const lost = (map: MapDef) =>
      [1, 2, 3].reduce((sum, seed) => {
        const { lives } = play({ ...level, map, startingLives: 1000 }, plan, seed);
        return sum + 1000 - lives;
      }, 0);
    expect(lost({ ...level.map, obstacles })).toBeGreaterThan(2 * lost(level.map));
  });
});
