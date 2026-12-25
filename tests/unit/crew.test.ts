import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { boulder, log, pond, stump } from '../../src/data/obstacles';
import type { GameEvent } from '../../src/sim/events';
import type { LevelDef, ObstacleDef } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld, stepWorld, type World } from '../../src/sim/world';

/** Nobody defends, so the dinos of a wave walk through and are gone. */
const level: LevelDef = { ...valleyLevel, startingLives: 1000 };

const objectIn = (world: World, def: ObstacleDef) => {
  const found = world.obstacles.find((obstacle) => obstacle.def === def);
  if (!found) throw new Error(`There is no ${def.name}`);
  return found;
};
const send = (world: World, def: ObstacleDef) =>
  applyCommand(world, { type: 'sendCrew', obstacle: objectIn(world, def).id });
const start = (world: World) => applyCommand(world, { type: 'startWave' });

/** Lets time pass until no dino is left. */
function finish(world: World): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < 20_000 && world.status === 'wave'; i++) events.push(...stepWorld(world));
  expect(world.status).not.toBe('wave');
  return events;
}
function playWave(world: World): GameEvent[] {
  start(world);
  return finish(world);
}

describe('the crew', () => {
  it('clears an object of one tile in one wave, for free', () => {
    const world = createWorld(level, 1);
    const { tile, id } = objectIn(world, boulder);
    send(world, boulder);
    expect(world.money).toBe(level.startingMoney);
    start(world);
    stepWorld(world);
    expect(canBuild(world, 'spear', tile)).toBe(false);
    const events = finish(world);
    expect(events.at(-1)).toMatchObject({ type: 'obstacleCleared', obstacle: { id, tile } });
    expect(canBuild(world, 'spear', tile)).toBe(true);
    expect(world.crew).toBeNull();
    // The level itself is not changed.
    expect(createWorld(level, 1).obstacles).toHaveLength(world.obstacles.length + 1);
  });

  it.each([
    [log, 2],
    [pond, 4],
  ])('needs a wave for each tile of $name', (def, waves) => {
    const world = createWorld(level, 1);
    send(world, def);
    for (let left = waves; left > 0; left--) {
      expect(objectIn(world, def).wavesLeft).toBe(left);
      playWave(world);
    }
    expect(world.obstacles.some((obstacle) => obstacle.def === def)).toBe(false);
  });

  it('does not count a wave that was running when it was sent', () => {
    const world = createWorld(level, 1);
    start(world);
    stepWorld(world);
    send(world, boulder);
    finish(world);
    expect(objectIn(world, boulder).wavesLeft).toBe(1);
    playWave(world);
    expect(world.obstacles.some(({ def }) => def === boulder && world.crew === null)).toBe(true);
    expect(world.obstacles).toHaveLength((level.map.obstacles?.length ?? 0) - 1);
  });

  it('counts each of several waves that overlap, once no dino is left', () => {
    const world = createWorld(level, 1);
    send(world, pond);
    for (let i = 0; i < 3; i++) start(world);
    stepWorld(world);
    expect(objectIn(world, pond).wavesLeft).toBe(4);
    finish(world);
    expect(objectIn(world, pond).wavesLeft).toBe(1);
  });

  it('works on one object at a time, and work done stays when it leaves', () => {
    const world = createWorld(level, 1);
    send(world, log);
    playWave(world);
    send(world, stump);
    expect(world.crew?.obstacle).toBe(objectIn(world, stump).id);
    playWave(world);
    expect(world.obstacles.some(({ def }) => def === stump)).toBe(false);
    expect(objectIn(world, log).wavesLeft).toBe(1);
    send(world, log);
    applyCommand(world, { type: 'callCrewBack' });
    playWave(world);
    expect(objectIn(world, log).wavesLeft).toBe(1);
  });

  it('keeps the running wave when it is sent again to where it is', () => {
    const world = createWorld(level, 1);
    send(world, log);
    start(world);
    stepWorld(world);
    send(world, log);
    finish(world);
    expect(objectIn(world, log).wavesLeft).toBe(1);
  });

  it('ignores objects that are not there, and games that are over', () => {
    const world = createWorld(level, 1);
    applyCommand(world, { type: 'sendCrew', obstacle: 99 });
    expect(world.crew).toBeNull();
    world.status = 'lost';
    send(world, log);
    expect(world.crew).toBeNull();
  });
});
