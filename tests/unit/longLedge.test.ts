import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { oryctodromeus } from '../../src/data/enemies';
import { highlandLevels } from '../../src/data/highlands';
import { spearThrower } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import { isBelow, tunnelsOf } from '../../src/sim/dig';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = highlandLevels.find(({ id }) => id === 'the-long-ledge');
if (!level) throw new Error('The Long Ledge is missing');
const { map } = level;

describe('The Long Ledge', () => {
  it('has both tunnels on its long straight, below the ledges', () => {
    const tunnels = tunnelsOf(map);
    expect(tunnels).toHaveLength(2);
    const [from, to] = [map.path[2], map.path[3]];
    for (const { from: hole, to: end } of map.softGround ?? [])
      for (const { x, y } of [hole, end]) {
        expect(y).toBe(from?.y);
        expect(x).toBeGreaterThan(from?.x ?? 0);
        expect(x).toBeLessThan(to?.x ?? 0);
      }
    expect(map.ledges?.tiles).toHaveLength(4);
    for (const { y } of map.ledges?.tiles ?? []) expect(y).toBeLessThan(from?.y ?? 0);
  });

  it('lets a family pass below a tower on a ledge, which cannot aim at it there', () => {
    const waves = [[{ enemy: oryctodromeus, count: 4, start: 0, interval: 0.4 }]];
    const world = createWorld({ ...level, waves, startingMoney: 1000 }, 1);
    const tile = map.ledges?.tiles[0] ?? { x: 0, y: 0 };
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile });
    applyCommand(world, { type: 'startWave' });
    const [tower] = world.towers;
    let hidden = 0;
    while (world.status === 'wave') {
      stepWorld(world);
      const target = tower && findTarget(world, tower);
      if (target) expect(isBelow(world, target)).toBe(false);
      hidden += world.enemies.filter((enemy) => isBelow(world, enemy)).length;
    }
    expect(hidden).toBeGreaterThan(0);
  });

  it('brings families in most waves, but never too many dinos at once', () => {
    const bringing = level.waves.filter((wave) => wave.some((g) => g.enemy === oryctodromeus));
    expect(bringing.length).toBeGreaterThan(level.waves.length / 2);
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
