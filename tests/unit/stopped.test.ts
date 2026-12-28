import { describe, expect, it } from 'vitest';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { isStopped, stopTower } from '../../src/sim/stopped';
import { toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const SECONDS = 4;
/** Harmless, so that the dino stays. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** A tower beside a dino that hardly moves. */
function start(def: TowerDef = spears) {
  const world = fight(def, { x: 3, y: 1 }, [3]);
  const [tower] = world.towers;
  const [enemy] = world.enemies;
  if (!tower || !enemy) throw new Error('Something is missing');
  return { world, tower, enemy };
}

const step = (world: World, steps = 1) =>
  Array.from({ length: steps }, () => stepWorld(world)).flatMap((events) =>
    events.map(({ type }) => type),
  );

describe('a stopped tower', () => {
  it('finds no target, fires nothing and does not reload, and then goes on', () => {
    const { world, tower } = start();
    tower.cooldown = 5;
    stopTower(tower, 'blow', SECONDS);
    expect(isStopped(world, tower)).toBe(true);
    expect(findTarget(world, tower)).toBeNull();
    expect(step(world, toSteps(SECONDS) - 1)).not.toContain('shotFired');
    expect(tower.cooldown).toBe(5);
    expect(step(world, 6)).toContain('shotFired');
    expect(isStopped(world, tower)).toBe(false);
  });

  it('does not slow dinos', () => {
    const { world, tower, enemy } = start(tarSprayer);
    step(world);
    expect(enemy.slowPercent).toBeGreaterThan(0);
    stopTower(tower, 'blow', SECONDS);
    enemy.tar = null;
    step(world);
    expect(enemy.slowPercent).toBe(0);
  });

  it('keeps the stop that lasts longer, and they do not add up', () => {
    const { tower } = start();
    stopTower(tower, 'blow', 3);
    stopTower(tower, 'blow', 1);
    expect(tower.stopped?.stepsLeft).toBe(toSteps(3));
    stopTower(tower, 'blow', 4);
    expect(tower.stopped?.stepsLeft).toBe(toSteps(4));
  });

  it('is saved', () => {
    const { world, tower } = start();
    stopTower(tower, 'blow', SECONDS);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(loaded.towers[0]?.stopped).toEqual(tower.stopped);
    step(loaded);
    expect(loaded.towers[0]?.stopped).not.toEqual(tower.stopped);
  });
});
