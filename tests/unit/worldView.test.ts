import { expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';

// The proof is in the type check: it fails if any line under an expected error starts to compile.
it('a view of the world cannot be used to change it', () => {
  const attempts = (world: WorldView) => {
    // @ts-expect-error: nothing can be assigned to
    world.money = 0;
    // @ts-expect-error: nor anything inside it
    if (world.enemies[0]) world.enemies[0].health = 0;
    // @ts-expect-error
    if (world.towers[0]) world.towers[0].cooldown = 0;
    // @ts-expect-error
    if (world.shots[0]) world.shots[0].to.x = 0;
    // @ts-expect-error: lists cannot grow or shrink
    world.enemies.pop();
    // @ts-expect-error
    world.pathTiles.add('0,0');
    // @ts-expect-error: drawing a random number would change what happens next
    world.rng.state = 0;
    // @ts-expect-error
    applyCommand(world, { type: 'startWave' });
    // @ts-expect-error
    stepWorld(world);
  };
  // A world itself is a view, so it can be handed to anything that only looks.
  const view: WorldView = createWorld(valleyLevel, 1);
  expect(attempts).toBeTypeOf('function');
  expect(view.money).toBe(valleyLevel.startingMoney);
});
