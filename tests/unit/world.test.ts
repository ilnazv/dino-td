import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valley } from '../../src/data/maps';
import {
  applyCommand,
  createWorld,
  STEP_SECONDS,
  stepWorld,
  type World,
} from '../../src/sim/world';

function run(world: World, seconds: number): void {
  const steps = Math.round(seconds / STEP_SECONDS);
  for (let i = 0; i < steps; i++) stepWorld(world);
}

/** The parts of a world that can be compared. */
function snapshot({ enemies, escaped }: World) {
  return structuredClone({ enemies, escaped });
}

describe('world', () => {
  it('walks a dino along the path at close to its listed speed', () => {
    const world = createWorld(valley, raptor, 1);
    run(world, 1);
    expect(world.enemies).toHaveLength(1);
    const distance = world.enemies[0]?.distance ?? 0;
    expect(distance).toBeGreaterThan(raptor.speed * 0.89);
    expect(distance).toBeLessThan(raptor.speed * 1.11);
  });

  it('counts a dino that reaches the end and sends another', () => {
    const world = createWorld(valley, raptor, 1);
    while (world.escaped === 0 && world.nextEnemyId < 3) stepWorld(world);
    stepWorld(world);
    expect(world.escaped).toBe(1);
    expect(world.enemies.map((enemy) => enemy.id)).toEqual([2]);
  });

  it('plays out the same way for the same seed, and differently for another', () => {
    const [a, b, c] = [7, 7, 8].map((seed) => {
      const world = createWorld(valley, raptor, seed);
      run(world, 30);
      return snapshot(world);
    });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('stands still while paused', () => {
    const world = createWorld(valley, raptor, 1);
    run(world, 1);
    const before = snapshot(world);
    applyCommand(world, { type: 'togglePause' });
    run(world, 1);
    expect(snapshot(world)).toEqual(before);
    applyCommand(world, { type: 'togglePause' });
    run(world, 1);
    expect(snapshot(world)).not.toEqual(before);
  });
});
