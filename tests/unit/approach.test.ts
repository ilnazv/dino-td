import { describe, expect, it } from 'vitest';
import { compy, raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import type { TowerDef, WaveDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

/** The path starts in the middle of a tile, so the map's edge is half a tile before it. */
const MAP_EDGE = -0.5;

/** Starts a wave with a tower right beside the first tile of the path. */
function start(tower: TowerDef, wave: WaveDef): World {
  const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
  applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x: 0, y: 1 } });
  expect(world.towers).toHaveLength(1);
  applyCommand(world, { type: 'startWave' });
  return world;
}

describe('dinos outside the map', () => {
  it('start beyond its edge and walk in at full speed', () => {
    const world = start(tarSprayer, [{ enemy: raptor, count: 1, start: 0, interval: 1 }]);
    stepWorld(world);
    const [dino] = world.enemies;
    expect(dino?.previousDistance).toBe(-valleyLevel.approach);
    while (dino && dino.distance < MAP_EDGE) {
      expect(dino.slowPercent).toBe(0);
      stepWorld(world);
    }
    stepWorld(world);
    expect(dino?.slowPercent).toBe(tarSprayer.attack.slowPercent);
  });

  it.each([spearThrower, catapult])('are ignored by a $kind until they are on it', (tower) => {
    const world = start(tower, [{ enemy: raptor, count: 1, start: 0, interval: 1 }]);
    stepWorld(world);
    const [dino] = world.enemies;
    let stepsOutside = 0;
    while (dino && dino.distance < MAP_EDGE) {
      expect(world.shots).toEqual([]);
      expect(dino.health).toBe(raptor.health);
      stepsOutside++;
      stepWorld(world);
    }
    expect(stepsOutside).toBeGreaterThan(0);
    expect(world.shots).toHaveLength(1);
  });

  it('are not hurt by a stone that lands next to them', () => {
    const slow = { ...compy, speed: 0.5, health: 1000 };
    const world = start(catapult, [{ enemy: slow, count: 2, start: 0, interval: 1.2 }]);
    while (world.shots.every(({ age, duration }) => age < duration)) stepWorld(world);
    const [first, second] = world.enemies;
    const landing = world.shots[0]?.to.x ?? 0;
    expect(second?.distance).toBeLessThan(MAP_EDGE);
    expect(landing - (second?.distance ?? 0)).toBeLessThan(catapult.attack.splashRadius);
    expect(first?.health).toBeLessThan(slow.health);
    expect(second?.health).toBe(slow.health);
  });
});
