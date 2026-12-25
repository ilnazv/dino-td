import { describe, expect, it } from 'vitest';
import { raptor } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { findTarget } from '../../src/sim/combat';
import type { GameEvent } from '../../src/sim/events';
import { loadWorld, type SavedWorld, saveWorld } from '../../src/sim/save';
import type { EnemyDef, LevelDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

/** Steps a spear is in the air. */
const FLIGHT_STEPS = 9;
const DAMAGE = spearThrower.attack.damage;

/** Stands still just inside the map. One spear does not defeat it. */
const dummy: EnemyDef = { ...raptor, speed: 0, health: 15, armor: 0 };

/** A long straight path along the top row, with these dinos all at once. */
function level(dinos: readonly EnemyDef[]): LevelDef {
  return {
    ...valleyLevel,
    approach: 0,
    startingMoney: 1000,
    waveRewards: [],
    map: {
      id: 'straight',
      width: 21,
      height: 5,
      path: [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
      ],
    },
    waves: [dinos.map((enemy) => ({ enemy, count: 1, start: 0, interval: 0 }))],
  };
}

function build(world: World, tower: TowerDef, x: number): void {
  applyCommand(world, { type: 'buildTower', tower: tower.id, tile: { x, y: 1 } });
}

/** A world with these towers along the second row, in which the first step of a wave is done. */
function fight(dinos: readonly EnemyDef[], ...towers: TowerDef[]): World {
  const world = createWorld(level(dinos), 1);
  towers.forEach((tower, x) => {
    build(world, tower, x);
  });
  applyCommand(world, { type: 'startWave' });
  stepWorld(world);
  return world;
}

function step(world: World, steps: number): GameEvent[] {
  return Array.from({ length: steps }, () => stepWorld(world)).flat();
}

const healths = (world: World) => world.enemies.map(({ health }) => health);
const targets = (world: World) => world.shots.map(({ targetId }) => targetId);

describe('a spear', () => {
  it('does its damage in the step in which it lands, and not before', () => {
    const world = fight([dummy], spearThrower);
    step(world, FLIGHT_STEPS - 1);
    expect(healths(world)).toEqual([dummy.health]);
    stepWorld(world);
    expect(healths(world)).toEqual([dummy.health - DAMAGE]);
  });

  it('hits its target wherever it has walked to by then', () => {
    // Walks far beyond the tower's range while the spear is in the air.
    const world = fight([{ ...dummy, speed: 60 }], spearThrower);
    step(world, FLIGHT_STEPS);
    expect(world.enemies[0]?.distance).toBeGreaterThan(spearThrower.range + 5);
    expect(healths(world)).toEqual([dummy.health - DAMAGE]);
  });

  it('lands without effect when its target has left the world', () => {
    const world = createWorld(level([{ ...dummy, speed: 30 }]), 1);
    build(world, spearThrower, 19);
    applyCommand(world, { type: 'startWave' });
    while (world.shots.length === 0) stepWorld(world);
    const money = world.money;
    // It gets through, which ends the wave, so the next steps of the game are not taken.
    while (world.status === 'wave') stepWorld(world);
    expect(world).toMatchObject({ money, enemies: [] });

    // With another dino still to come the wave goes on, and the spear lands.
    const longer = createWorld(level([{ ...dummy, speed: 30 }, dummy]), 1);
    build(longer, spearThrower, 19);
    applyCommand(longer, { type: 'startWave' });
    while (longer.shots.length === 0) stepWorld(longer);
    const events = step(longer, FLIGHT_STEPS);
    expect(events.map(({ type }) => type)).toEqual(['dinoEscaped', 'shotLanded']);
    expect(healths(longer)).toEqual([dummy.health]);
  });

  it('loses the armor of the dino it lands on', () => {
    const world = fight([{ ...dummy, armor: 4 }], spearThrower);
    expect(world.shots).toMatchObject([{ damage: DAMAGE }]);
    step(world, FLIGHT_STEPS);
    expect(healths(world)).toEqual([dummy.health - DAMAGE + 4]);
  });

  it('still lands when its tower has been sold', () => {
    const world = fight([dummy], spearThrower);
    applyCommand(world, { type: 'sellTower', id: 1 });
    step(world, FLIGHT_STEPS);
    expect(healths(world)).toEqual([dummy.health - DAMAGE]);
  });
});

describe('a dino that the spears in the air will defeat', () => {
  const doomed = { ...dummy, health: DAMAGE };

  it('is passed over for the next one', () => {
    const world = fight([doomed, doomed], spearThrower, spearThrower, spearThrower);
    // Two dinos need only two spears.
    expect(targets(world)).toEqual([1, 2]);
  });

  it('takes as many spears as it needs, and no more', () => {
    const world = fight([dummy, dummy], spearThrower, spearThrower, spearThrower);
    expect(targets(world)).toEqual([1, 1, 2]);
  });

  it('is still aimed at when its armor will save it', () => {
    const world = fight([{ ...dummy, armor: 4 }, dummy], spearThrower, spearThrower);
    expect(targets(world)).toEqual([1, 1]);
  });

  it('is counted by its health now, not counting spears that have landed', () => {
    const world = fight([dummy], spearThrower);
    step(world, FLIGHT_STEPS - 1);
    // Ready in the very step in which the first spear lands.
    build(world, spearThrower, 1);
    stepWorld(world);
    expect(targets(world)).toEqual([1, 1]);
  });

  it('is left alone by catapults', () => {
    const world = fight([doomed], spearThrower, catapult);
    expect(world.shots).toMatchObject([{ def: spearThrower }]);
  });

  it('is still slowed by tar, whose sprayer goes on spraying', () => {
    const world = fight([{ ...doomed, speed: 1 }], spearThrower, tarSprayer);
    stepWorld(world);
    const [spear, sprayer] = world.towers;
    if (!spear || !sprayer) throw new Error('A tower is missing');
    expect(findTarget(world, spear)).toBeNull();
    expect(findTarget(world, sprayer)).toBe(world.enemies[0]);
    expect(world.enemies[0]?.slowPercent).toBe(tarSprayer.attack.slowPercent);
  });

  it('keeps the wave going while it still walks', () => {
    const world = fight([{ ...doomed, speed: 1 }], spearThrower);
    step(world, FLIGHT_STEPS - 1);
    expect(world).toMatchObject({ status: 'wave', enemies: [{ health: DAMAGE }] });
    stepWorld(world);
    expect(world).toMatchObject({ status: 'won', enemies: [] });
  });

  it('is not doomed by stones, which can miss', () => {
    const world = fight([doomed], catapult, spearThrower);
    expect(world.shots).toMatchObject([{ def: catapult }, { def: spearThrower }]);
  });

  it('is still left alone in a saved game, whose spears land as before', () => {
    // Told apart by their ids, which is how a saved game names them.
    const dinos = [{ ...doomed, id: 'doomed' }, dummy];
    const world = fight(dinos, spearThrower);
    // Past the first step, a dino that stands still reads as 0 and not -0, which JSON cannot hold.
    stepWorld(world);
    const json = JSON.stringify(saveWorld(world));
    const copy = loadWorld(level(dinos), JSON.parse(json) as SavedWorld);
    expect(copy).toEqual(world);
    build(copy, spearThrower, 1);
    stepWorld(copy);
    expect(targets(copy)).toEqual([1, 2]);
    step(copy, FLIGHT_STEPS);
    // The first dino is gone, and the second has taken one spear.
    expect(healths(copy)).toEqual([dummy.health - DAMAGE]);
  });
});
