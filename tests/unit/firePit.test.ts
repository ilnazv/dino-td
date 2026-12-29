import { describe, expect, it } from 'vitest';
import { rankObjects, rankTiles } from '../../scripts/balance/tiles';
import { coldWith, fireAt } from '../../src/data/cold';
import { boulder, firePit } from '../../src/data/obstacles';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { coldTrial } from '../../src/data/trials';
import { coldAt, warmPlaces, warmthAt } from '../../src/sim/cold';
import type { MapDef, PlacedObstacle, TowerDef } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld, stepWorld, type World } from '../../src/sim/world';

const pit: PlacedObstacle = { def: firePit, tile: { x: 3, y: 4 } };
const beside = { x: 4, y: 4 };

function start(
  obstacles: readonly PlacedObstacle[] = [pit],
  cold: MapDef['cold'] = coldWith(),
  towers: readonly TowerDef[] = [spearThrower],
): World {
  const map = { ...coldTrial.map, cold, obstacles };
  // Nobody is a match for these lives, so the game goes on.
  return createWorld({ ...coldTrial, towers, map, startingLives: 1000 }, 1);
}

/** Sends the crew to the first object, and plays until the wave that starts now has ended. */
function light(world: World): void {
  applyCommand(world, { type: 'sendCrew', obstacle: 1 });
  applyCommand(world, { type: 'startWave' });
  while (world.wavesEnded < 1) stepWorld(world);
}

describe('a burned-out campfire', () => {
  it('warms nothing, and nothing can be built on it', () => {
    const world = start();
    expect(warmPlaces(world)).toEqual([]);
    expect(coldAt(world, beside)).not.toBeNull();
    expect(canBuild(world, spearThrower.id, pit.tile)).toBe(false);
  });

  it('burns once the crew has worked on it for one wave, and warms the 8 tiles around it', () => {
    const world = start();
    light(world);
    expect(world.obstacles).toEqual([]);
    expect(world.crew).toBeNull();
    expect(warmthAt(world, pit.tile)?.kind).toBe('fire');
    for (let x = 1; x <= 5; x++)
      for (let y = 2; y <= 6; y++) {
        const isWarm = Math.max(Math.abs(x - 3), Math.abs(y - 4)) <= 1;
        expect(coldAt(world, { x, y }) === null).toBe(isWarm);
      }
    // It still takes up its tile.
    expect(canBuild(world, spearThrower.id, pit.tile)).toBe(false);
    expect(canBuild(world, spearThrower.id, beside)).toBe(true);
  });

  it('stays cold as long as nobody lights it', () => {
    const world = start();
    applyCommand(world, { type: 'startWave' });
    while (world.wavesEnded < 1) stepWorld(world);
    expect(coldAt(world, beside)).not.toBeNull();
  });
});

describe('simulated players', () => {
  const scoreOf = (world: World) => rankObjects(world)[0]?.score ?? 0;

  it('light a fire by the road rather than one far from it', () => {
    const far = { def: firePit, tile: { x: 14, y: 9 } };
    const best = rankTiles(start([]), spearThrower)[0]?.tile ?? beside;
    const near = { def: firePit, tile: { x: best.x - 1, y: best.y } };
    expect(rankObjects(start([far, near]))[0]?.id).toBe(2);
  });

  it('see no use in a fire where it is warm already, or for towers that do not feel the cold', () => {
    expect(scoreOf(start())).toBeGreaterThan(0);
    const around = [fireAt(2, 4), fireAt(4, 4), fireAt(3, 3), fireAt(3, 5)];
    expect(scoreOf(start([pit], coldWith(...around)))).toBe(0);
    expect(scoreOf(start([pit], coldWith(), [tarSprayer]))).toBe(0);
  });

  it('still clear objects that block a good tile', () => {
    expect(scoreOf(start([{ ...pit, def: boulder }]))).toBeGreaterThan(0);
  });
});
