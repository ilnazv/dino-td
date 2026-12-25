import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { STEP_SECONDS } from '../../src/sim/time';
import type { EnemyDef, LevelDef, WaveDef } from '../../src/sim/types';
import {
  applyCommand,
  createWorld,
  earlyStartBonus,
  stepWorld,
  type World,
} from '../../src/sim/world';

const wave = (enemy: EnemyDef, count = 1, interval = 1): WaveDef => [
  { enemy, count, start: 0, interval },
];

function level(waves: readonly WaveDef[], startingLives = 20): LevelDef {
  return { ...valleyLevel, approach: 0, waves, waveRewards: [], startingLives };
}

function run(world: World, seconds: number): void {
  const steps = Math.round(seconds / STEP_SECONDS);
  for (let i = 0; i < steps; i++) stepWorld(world);
}

/** Starts the next wave and plays until it ends, one way or another. */
function playWave(world: World): void {
  applyCommand(world, { type: 'startWave' });
  for (let i = 0; i < 100_000 && world.status === 'wave'; i++) stepWorld(world);
}

/** The parts of a world that change and can be compared. */
function snapshot({ rng, level, ...state }: World) {
  return structuredClone(state);
}

describe('waves', () => {
  it('wait for the player to start them', () => {
    const world = createWorld(level([wave(raptor)]), 1);
    run(world, 5);
    expect(world).toMatchObject({ status: 'ready', wave: 0, enemies: [] });
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    expect(world).toMatchObject({ status: 'wave', wave: 1 });
    expect(world.enemies).toHaveLength(1);
  });

  it('send enemies at their set times', () => {
    const world = createWorld(level([wave(compy, 3, 1)]), 1);
    applyCommand(world, { type: 'startWave' });
    const seen = [0.5, 1, 1].map((seconds) => {
      run(world, seconds);
      return world.enemies.length;
    });
    expect(seen).toEqual([1, 2, 3]);
  });

  it('can be started while others are running, and all of them play on together', () => {
    const world = createWorld(level([wave(raptor, 3, 1), wave(compy, 2, 1)]), 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 0.5);
    applyCommand(world, { type: 'startWave' });
    expect(world.wave).toBe(2);
    const kinds = () => world.enemies.map(({ def }) => def.id);
    expect(kinds()).toEqual(['raptor']);
    // Each dino comes as long after the start of its own wave as it would alone.
    run(world, 0.1);
    expect(kinds()).toEqual(['raptor', 'compy']);
    run(world, 0.5);
    expect(kinds()).toEqual(['raptor', 'compy', 'raptor']);
    run(world, 1);
    expect(kinds()).toEqual(['raptor', 'compy', 'raptor', 'compy', 'raptor']);
  });

  it('keep shots in the air when another is started', () => {
    const world = createWorld(level([wave(triceratops), wave(raptor)]), 1);
    applyCommand(world, { type: 'buildTower', tower: 'spear', tile: { x: 1, y: 1 } });
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 10_000 && world.shots.length === 0; i++) stepWorld(world);
    const shots = [...world.shots];
    expect(shots).toHaveLength(1);
    applyCommand(world, { type: 'startWave' });
    expect(world.shots).toEqual(shots);
  });

  it('pay a bonus when started while dinos are left, and only then', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), earlyStartBonus: 7 }, 1);
    const { money } = world;
    expect(earlyStartBonus(world)).toBe(0);
    applyCommand(world, { type: 'startWave' });
    expect(world.money).toBe(money);
    expect(earlyStartBonus(world)).toBe(7);
    applyCommand(world, { type: 'startWave' });
    expect(world.money).toBe(money + 7);

    // Between waves it is not early any more.
    for (let i = 0; i < 10_000 && world.status === 'wave'; i++) stepWorld(world);
    expect(earlyStartBonus(world)).toBe(0);
    applyCommand(world, { type: 'startWave' });
    // There is no wave left to start.
    expect(earlyStartBonus(world)).toBe(0);
    applyCommand(world, { type: 'startWave' });
    expect(world.money).toBe(money + 7);
  });

  it('pay their reward once no dino is left', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), earlyStartBonus: 7, waveRewards: [40, 50] }, 1);
    const { money } = world;
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    expect(world.money).toBe(money);
    // Both run together from here, so both are paid when the second one ends.
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', wave: 2, money: money + 7 + 40 + 50 });
    // The last wave has no reward here.
    playWave(world);
    expect(world).toMatchObject({ status: 'won', money: money + 7 + 40 + 50 });
  });

  it('pay nothing when the game is lost', () => {
    const world = createWorld({ ...level([wave(raptor)], 1), waveRewards: [40] }, 1);
    const { money } = world;
    playWave(world);
    expect(world).toMatchObject({ status: 'lost', money });
  });

  it('can be started while paused, and wait with the others', () => {
    const world = createWorld(level([wave(raptor), wave(raptor)]), 1);
    applyCommand(world, { type: 'startWave' });
    applyCommand(world, { type: 'togglePause' });
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    expect(world).toMatchObject({ wave: 2, paused: true, enemies: [] });
  });

  it('are only won once all have started and no dino is left', () => {
    const world = createWorld(level([wave(raptor), wave(raptor), wave(compy)]), 1);
    applyCommand(world, { type: 'startWave' });
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', wave: 2, lives: 18 });
    playWave(world);
    expect(world).toMatchObject({ status: 'won', wave: 3, lives: 17 });
    applyCommand(world, { type: 'startWave' });
    expect(world).toMatchObject({ status: 'won', wave: 3 });
  });

  it('move enemies at close to their listed speed', () => {
    const world = createWorld(level([wave(raptor)]), 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    const distance = world.enemies[0]?.distance ?? 0;
    expect(distance).toBeGreaterThan(raptor.speed * 0.89);
    expect(distance).toBeLessThan(raptor.speed * 1.11);
  });
});

describe('lives, winning and losing', () => {
  it('starts with the level’s money and lives', () => {
    expect(createWorld(valleyLevel, 1)).toMatchObject({
      money: valleyLevel.startingMoney,
      lives: valleyLevel.startingLives,
    });
  });

  it('takes the lives each escaped enemy costs, then waits for the next wave', () => {
    const world = createWorld(level([wave(raptor, 2), wave(triceratops), wave(raptor)]), 1);
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', lives: 18 });
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', lives: 15 });
  });

  it('is won by surviving the last wave', () => {
    const world = createWorld(level([wave(raptor), wave(raptor)]), 1);
    playWave(world);
    playWave(world);
    expect(world).toMatchObject({ status: 'won', lives: 18 });
  });

  it('is lost when lives run out, even on the last wave, and never goes below zero', () => {
    const world = createWorld(level([wave(triceratops)], 2), 1);
    playWave(world);
    expect(world).toMatchObject({ status: 'lost', lives: 0 });
  });

  it('stays over once it is over', () => {
    const world = createWorld(level([wave(raptor, 3), wave(raptor)], 1), 1);
    playWave(world);
    const before = snapshot(world);
    expect(before.enemies.length).toBeGreaterThan(0);
    applyCommand(world, { type: 'startWave' });
    applyCommand(world, { type: 'togglePause' });
    run(world, 5);
    expect(snapshot(world)).toEqual(before);
  });
});

describe('time', () => {
  it('plays out the same way for the same seed, and differently for another', () => {
    const [a, b, c] = [7, 7, 8].map((seed) => {
      const world = createWorld(valleyLevel, seed);
      applyCommand(world, { type: 'startWave' });
      run(world, 5);
      return snapshot(world);
    });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('stands still while paused', () => {
    const world = createWorld(level([wave(raptor)]), 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    applyCommand(world, { type: 'togglePause' });
    const before = snapshot(world);
    run(world, 1);
    expect(snapshot(world)).toEqual(before);
    applyCommand(world, { type: 'togglePause' });
    run(world, 1);
    expect(world.enemies[0]?.distance).toBeGreaterThan(before.enemies[0]?.distance ?? 0);
  });
});

describe('valley level', () => {
  const kinds = valleyLevel.waves.map((groups) => groups.map((group) => group.enemy.id));

  it('has ten waves that bring in each dino when the design says', () => {
    expect(kinds).toHaveLength(10);
    expect(kinds.findIndex((wave) => wave.includes('compy'))).toBe(0);
    expect(kinds.findIndex((wave) => wave.includes('raptor'))).toBe(2);
    expect(kinds.findIndex((wave) => wave.includes('triceratops'))).toBe(5);
  });

  it('is lost without any towers', () => {
    const world = createWorld(valleyLevel, 1);
    for (let i = 0; i < kinds.length; i++) playWave(world);
    expect(world.status).toBe('lost');
  });
});
