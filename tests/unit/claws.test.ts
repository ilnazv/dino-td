import { describe, expect, it } from 'vitest';
import { winterclaw } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { spearThrower, towers } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { toSteps } from '../../src/sim/time';
import type { LevelDef, MapDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';
import { cueOf } from '../../src/sound/cues';

const { afterSeconds, strikesAfterSeconds, reach, tilesPerSecond, seconds } = winterclaw.claws;

const map: MapDef = {
  id: 'straight',
  width: 41,
  height: 7,
  path: [
    { x: 0, y: 3 },
    { x: 40, y: 3 },
  ],
};

/** Winterclaw alone on a straight road, with towers beside it at these places. It hardly walks. */
function start(...places: readonly number[]): World {
  const enemy = { ...winterclaw, health: 1e6, speed: 0.001 };
  const level: LevelDef = {
    ...valleyLevel,
    map,
    approach: 0,
    towers,
    startingMoney: 5000,
    waves: [[{ enemy, count: 1, start: 0, interval: 1 }]],
  };
  const world = createWorld(level, 1);
  for (const x of places)
    applyCommand(world, { type: 'buildTower', tower: spearThrower.id, tile: { x, y: 2 } });
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  dinoOf(world).distance = 10;
  return world;
}

function dinoOf(world: World) {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('It has not come');
  return enemy;
}

/** Steps until something like this happens, and returns it. */
function until<Type extends GameEvent['type']>(world: World, type: Type, most = 60) {
  for (let i = 0; i < toSteps(most); i++) {
    const found = stepWorld(world).filter((event) => event.type === type);
    if (found.length > 0) return found as Extract<GameEvent, { type: Type }>[];
  }
  return [];
}

const wait = (world: World, length: number) => {
  for (let i = 0; i < toSteps(length); i++) stepWorld(world);
};
const frozen = (world: World) => world.towers.map(({ stopped }) => stopped?.by === 'ice');

describe('the ice claws of Winterclaw', () => {
  it('come between two blizzards, and it stands still meanwhile', () => {
    const world = start(11);
    until(world, 'blizzardRaised');
    wait(world, afterSeconds - 0.1);
    expect(dinoOf(world).raking).toBe(0);
    wait(world, 0.2);
    expect(dinoOf(world).raking).toBeGreaterThan(0);
    const { distance } = dinoOf(world);
    wait(world, strikesAfterSeconds);
    expect(dinoOf(world).distance).toBe(distance);
    expect(until(world, 'blizzardRaised')).toHaveLength(1);
    expect(until(world, 'spikesSent')).toHaveLength(1);
  });

  it('send spikes to the two nearest towers, which take time to get there', () => {
    const world = start(15, 11, 13);
    const sent = until(world, 'spikesSent');
    expect(sent.map(({ to }) => to.x)).toEqual([11, 13]);
    expect(frozen(world)).toEqual([false, false, false]);
    until(world, 'towerFrozen');
    expect(frozen(world)).toEqual([false, true, false]);
    until(world, 'towerFrozen');
    expect(frozen(world)).toEqual([false, true, true]);
    expect(sent[1]?.seconds).toBeCloseTo(Math.hypot(3, 1) / tilesPerSecond, 1);
  });

  it('leave a frozen tower free after a while, and it throws again', () => {
    const world = start(11);
    until(world, 'towerFrozen');
    wait(world, seconds - 0.1);
    expect(frozen(world)).toEqual([true]);
    wait(world, 0.2);
    expect(frozen(world)).toEqual([false]);
    expect(until(world, 'shotFired', 3).length).toBeGreaterThan(0);
  });

  it('never stop more than two towers, and none for more than a third of the time', () => {
    const world = start(9, 11, 13, 15);
    const stopped = [0, 0, 0, 0];
    const length = toSteps(100);
    for (let i = 0; i < length; i++) {
      stepWorld(world);
      const now = frozen(world);
      expect(now.filter(Boolean).length).toBeLessThanOrEqual(2);
      now.forEach((isFrozen, k) => {
        if (isFrozen) stopped[k] = (stopped[k] ?? 0) + 1;
      });
    }
    expect(Math.max(...stopped)).toBeGreaterThan(0);
    expect(Math.max(...stopped) / length).toBeLessThan(1 / 3);
  });

  it('wait until a tower is near', () => {
    const world = start(12 + reach);
    expect(until(world, 'spikesSent')).toEqual([]);
    dinoOf(world).distance += 4;
    expect(until(world, 'spikesSent')).toHaveLength(1);
  });

  it('freeze nothing if it is defeated before they hit the ground, or if the tower is sold', () => {
    const beaten = start(11);
    while (dinoOf(beaten).raking === 0) stepWorld(beaten);
    beaten.enemies = [];
    expect(until(beaten, 'spikesSent', 5)).toEqual([]);
    const world = start(11);
    until(world, 'spikesSent');
    applyCommand(world, { type: 'sellTower', id: 1 });
    expect(until(world, 'towerFrozen', 5)).toEqual([]);
    expect(world.spikes).toEqual([]);
  });

  it('are saved with the spikes on their way', () => {
    const world = start(11, 15);
    until(world, 'spikesSent');
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    expect(world.spikes).toHaveLength(2);
    expect(loaded).toEqual({ ...world, rng: loaded.rng });
  });

  it('can be heard', () => {
    const world = start(11);
    const [sent] = until(world, 'spikesSent');
    expect(sent && cueOf(sent)).toBe('iceClaws');
  });
});
