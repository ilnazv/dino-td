import { describe, expect, it } from 'vitest';
import { cryolophosaurus } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import { stopTower } from '../../src/sim/stopped';
import { toSteps } from '../../src/sim/time';
import type { TowerDef } from '../../src/sim/types';
import { type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { aimsSeconds, everySeconds, seconds } = cryolophosaurus.freezes;
const aims = toSteps(aimsSeconds);

/** Harmless, so that only the ice matters. */
const spears = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;

/** One that hardly moves, this many tiles along a straight road that leads towards the only tower. */
function start(distance = 5): World {
  const world = fight(spears, { x: 7, y: 0 }, [distance], cryolophosaurus);
  Object.assign(dinoOf(world), { speed: 0.001 });
  return world;
}

function dinoOf(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('There is none');
  return enemy;
}

const run = (world: World, steps: number) =>
  Array.from({ length: steps }, () => stepWorld(world)).flat();
const count = (events: ReturnType<typeof run>, type: string) =>
  events.filter((event) => event.type === type).length;

describe('a Cryolophosaurus', () => {
  it('stops to breathe in, and then freezes the tower, which melts again', () => {
    const world = start();
    run(world, 1);
    const { distance } = dinoOf(world);
    expect(count(run(world, aims - 1), 'towerFrozen')).toBe(0);
    expect(dinoOf(world).distance).toBe(distance);
    expect(count(run(world, 1), 'towerFrozen')).toBe(1);
    expect(world.towers[0]?.stopped?.by).toBe('ice');
    world.shots = [];
    expect(count(run(world, toSteps(seconds) - 1), 'shotFired')).toBe(0);
    expect(world.towers[0]?.stopped).not.toBeNull();
    run(world, 1);
    expect(world.towers[0]?.stopped).toBeNull();
    expect(count(run(world, toSteps(1)), 'shotFired')).toBeGreaterThan(0);
  });

  it('does it again after a while', () => {
    const world = start();
    expect(count(run(world, 1 + aims + toSteps(everySeconds)), 'towerFrozen')).toBe(2);
  });

  it('freezes nothing if it is defeated while it breathes in, or if no tower is near', () => {
    const world = start();
    run(world, aims - 2);
    dinoOf(world).health = 0;
    expect(count(run(world, 10), 'towerFrozen')).toBe(0);
    expect(count(run(start(1), aims * 3), 'towerFrozen')).toBe(0);
  });

  it('does not start while it is held', () => {
    const world = start();
    dinoOf(world).held = aims * 2;
    expect(count(run(world, aims * 2), 'towerFrozen')).toBe(0);
  });

  it('does not add its ice to what stops the tower already', () => {
    const world = start();
    const [tower] = world.towers;
    if (!tower) throw new Error('There is none');
    stopTower(tower, 'ice', seconds);
    expect(count(run(world, aims + 1), 'towerFrozen')).toBe(1);
    expect(tower.stopped?.stepsLeft).toBeLessThanOrEqual(toSteps(seconds));
  });
});
