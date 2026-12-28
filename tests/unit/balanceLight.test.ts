import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { place, rankTiles, seenAlong } from '../../scripts/balance/tiles';
import { darkTrial } from '../../src/data/hollow';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, isOver, stepWorld, type World } from '../../src/sim/world';

const BOUGHT = [spearThrower, spearThrower, catapult, spearThrower, tarSprayer, spearThrower];

/** The same world, for a player who does not notice that it is dark. */
function asIfLit(world: World): World {
  const { dark: _, ...map } = world.level.map;
  return { ...world, level: { ...world.level, map } };
}

/** The same towers, each on the tile that looks best to a player who knows the light or to one who does not. */
function build(knowsLight: boolean): World {
  const world = createWorld(darkTrial, 1);
  for (const def of BOUGHT) {
    const tile = rankTiles(knowsLight ? world : asIfLit(world), def)[0]?.tile;
    if (!tile || !place(world, { def, tile })) throw new Error(`No place for ${def.id}`);
  }
  return world;
}

/** How many dinos the towers defeat until the level is over. */
function defeated(world: World): number {
  let count = 0;
  applyCommand(world, { type: 'startWave' });
  while (!isOver(world))
    count += stepWorld(world).filter(({ type }) => type === 'dinoDefeated').length;
  return count;
}

describe('simulated players in the dark', () => {
  it('do clearly better with the same towers when they use the light', () => {
    const [used, ignored] = [defeated(build(true)), defeated(build(false))];
    expect(used).toBeGreaterThan(ignored * 1.2);
  });

  it('expect less of a tower that sees little of the road', () => {
    const [world, wave] = [build(true), darkTrial.waves[0] ?? []];
    expect(forecast(world, world.towers, wave)).toBeLessThan(
      forecast(asIfLit(world), world.towers, wave),
    );
  });

  it('know that tar gives dinos away, and need no light where it is not dark', () => {
    const world = createWorld(darkTrial, 1);
    const tile = { x: 2, y: 6 };
    const lit = (def: TowerDef) => seenAlong(world, [{ def, tile }])?.filter(Boolean).length ?? 0;
    expect(lit(tarSprayer)).toBeGreaterThan(lit(spearThrower));
    expect(seenAlong(asIfLit(world), [], true)).toBeNull();
  });
});
