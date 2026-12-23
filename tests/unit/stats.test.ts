import { describe, expect, it, vi } from 'vitest';
import { compy } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower } from '../../src/data/towers';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

/** As an upgrade would, without changing the definition. */
const LONG_RANGE = 8;
vi.mock('../../src/sim/stats', async (importOriginal) => {
  const stats = await importOriginal<typeof import('../../src/sim/stats')>();
  return {
    ...stats,
    towerStats: (...args: Parameters<typeof stats.towerStats>) => ({
      ...stats.towerStats(...args),
      range: LONG_RANGE,
    }),
  };
});

describe("a tower's numbers", () => {
  it('come from the stats, so a longer range there lets it aim further', () => {
    // A straight road, with the tower halfway along it, far from where dinos come in.
    const path = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
    ];
    const map = { id: 'straight', width: 21, height: 5, path };
    const world = createWorld({ ...valleyLevel, map }, 1);
    const tile = { x: 10, y: 1 };
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 2000 && world.shots.length === 0; i++) stepWorld(world);

    const { to, duration } = world.shots[0] ?? { to: tile, duration: 0 };
    for (let i = 0; i < duration; i++) stepWorld(world);
    const distance = Math.hypot(to.x - tile.x, to.y - tile.y);
    expect(world.enemies[0]?.health).toBeLessThan(compy.health);
    expect(distance).toBeGreaterThan(spearThrower.range);
    expect(distance).toBeLessThanOrEqual(LONG_RANGE);
  });
});
