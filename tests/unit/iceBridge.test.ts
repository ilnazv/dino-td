import { describe, expect, it } from 'vitest';
import { passLevels } from '../../src/data/pass';
import { iceAt, iceUnder } from '../../src/sim/ice';
import { pathLength, pointAt } from '../../src/sim/path';
import { applyCommand, createWorld, isOver, stepWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'the-ice-bridge');
if (!level) throw new Error('The Ice Bridge is missing');
const { map } = level;
const length = pathLength(map.path);
const STEP = 0.1;
/** Where along the road there is ice. */
const icy = Array.from({ length: Math.floor(length / STEP) }, (_, i) => i * STEP).filter(
  (distance) => iceAt(map, pointAt(map.path, distance)),
);

describe('The Ice Bridge', () => {
  it('has one long stretch of ice in the middle of its road', () => {
    const [from = 0, to = 0] = [icy[0], icy.at(-1)];
    // In one piece.
    expect(icy).toHaveLength(Math.round((to - from) / STEP) + 1);
    expect(to - from).toBeGreaterThan(6);
    expect(from).toBeGreaterThan(length / 4);
    expect(to).toBeLessThan((length * 3) / 4);
  });

  it('lets every dino of its waves slide over the ice, and none stand still on it to use a skill', () => {
    const waves = [level.waves.flat().map((group) => ({ ...group, count: 1, start: 0 }))];
    const world = createWorld({ ...level, waves, startingMoney: 1000 }, 1);
    // Close enough to the ice for the club of an Ankylosaurus.
    applyCommand(world, { type: 'buildTower', tower: 'spear', tile: { x: 8, y: 4 } });
    expect(world.towers).toHaveLength(1);
    applyCommand(world, { type: 'startWave' });
    const slid = new Set<string>();
    while (!isOver(world) && world.status === 'wave') {
      stepWorld(world);
      for (const enemy of world.enemies) {
        if (!iceUnder(world, enemy)) continue;
        slid.add(enemy.def.id);
        expect(enemy.swinging).toBe(0);
      }
    }
    expect([...slid].sort()).toEqual(['ankylosaurus', 'stegosaurus', 'triceratops']);
  });
});
