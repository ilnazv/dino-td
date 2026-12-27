import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { STEP_SECONDS } from '../../src/sim/time';
import type { EnemyDef, LevelDef, WaveDef } from '../../src/sim/types';
import {
  applyCommand,
  canStartWave,
  createWorld,
  earlyStartBonus,
  stepWorld,
  type World,
  waitShare,
} from '../../src/sim/world';

const wave = (enemy: EnemyDef, count = 1, interval = 1): WaveDef => [
  { enemy, count, start: 0, interval },
];

function level(waves: readonly WaveDef[], startingLives = 20): LevelDef {
  return { ...valleyLevel, approach: 0, waves, waveRewards: [], startingLives };
}

const noBonus = { earlyStartBonus: 0, lateStartBonus: 0 };
/** Two waves with a short break, and numbers that do not follow the game's. */
const withBreak: LevelDef = {
  ...level([wave(raptor), wave(raptor)]),
  waveBreakSeconds: 5,
  earlyStartBonus: 20,
  lateStartBonus: 1,
};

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

  it('start by themselves after a break, without a bonus', () => {
    const world = createWorld(withBreak, 1);
    playWave(world);
    const { money } = world;
    expect(world).toMatchObject({ status: 'ready', wave: 1 });
    run(world, 4.9);
    expect(world).toMatchObject({ status: 'ready', wave: 1 });
    run(world, 0.1);
    expect(world).toMatchObject({ status: 'wave', wave: 2, money, waveStep: 0 });
    // Nothing follows the last wave.
    while (world.status === 'wave') stepWorld(world);
    run(world, 20);
    expect(world).toMatchObject({ status: 'won', wave: 2, breakLeft: null });
  });

  it('pay a bonus when started early, which falls from the most to the least', () => {
    const world = createWorld(withBreak, 1);
    expect(earlyStartBonus(world)).toBe(0);
    applyCommand(world, { type: 'startWave' });
    expect(world.money).toBe(withBreak.startingMoney);

    const bonuses = [earlyStartBonus(world)];
    for (;;) {
      stepWorld(world);
      if (world.status !== 'wave') break;
      bonuses.push(earlyStartBonus(world));
    }
    expect(bonuses[0]).toBe(20);
    expect(bonuses.at(-1)).toBe(1);
    expect(bonuses).toEqual([...bonuses].sort((a, b) => b - a));
    expect(new Set(bonuses).size).toBe(20);
    // It stays at the least during the break.
    expect(earlyStartBonus(world)).toBe(1);
  });

  it('pay the bonus that was shown, and then offer the most again', () => {
    const world = createWorld(level([wave(raptor), wave(raptor), wave(raptor)]), 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 4);
    const { money } = world;
    const bonus = earlyStartBonus(world);
    expect(bonus).toBeGreaterThan(1);
    expect(bonus).toBeLessThan(valleyLevel.earlyStartBonus);
    expect(applyCommand(world, { type: 'startWave' })).toEqual([
      { type: 'waveStarted', wave: 2, bonus },
    ]);
    expect(world.money).toBe(money + bonus);
    expect(earlyStartBonus(world)).toBe(valleyLevel.earlyStartBonus);
    applyCommand(world, { type: 'startWave' });
    // There is no wave left to start.
    expect(earlyStartBonus(world)).toBe(0);
  });

  it('pay the least once the bonus has run out, part of the way through', () => {
    const world = createWorld({ ...withBreak, startWaitSeconds: 0, bonusFadeShare: 0.5 }, 1);
    applyCommand(world, { type: 'startWave' });
    const seconds = world.waveSeconds;
    run(world, seconds * 0.25);
    expect(Math.abs(earlyStartBonus(world) - 10.5)).toBeLessThan(1);
    run(world, seconds * 0.26);
    expect(world.status).toBe('wave');
    expect(earlyStartBonus(world)).toBe(1);
  });

  it('keep the whole bonus until the next one is offered', () => {
    const world = createWorld({ ...withBreak, startWaitSeconds: 1.5 }, 1);
    applyCommand(world, { type: 'startWave' });
    while (world.startWait > 0) {
      expect(earlyStartBonus(world)).toBe(20);
      stepWorld(world);
    }
    expect(world.waveStep).toBe(90);
    expect(earlyStartBonus(world)).toBe(20);
    run(world, 1);
    expect(earlyStartBonus(world)).toBeLessThan(20);
  });

  it('come closer evenly through the wave and the break after it', () => {
    const world = createWorld(withBreak, 1);
    expect(waitShare(world)).toBe(1);
    applyCommand(world, { type: 'startWave' });
    while (world.startWait > 0) stepWorld(world);
    const shares = [waitShare(world)];
    expect(shares[0]).toBe(1);
    while (world.wave === 1) {
      stepWorld(world);
      if (world.wave === 1) shares.push(waitShare(world));
    }
    expect(shares.at(-1)).toBeCloseTo(0, 2);
    // Every step takes the same share, also the one from the wave to the break.
    const steps = shares.slice(1).map((share, i) => (shares[i] ?? 0) - share);
    expect(Math.min(...steps)).toBeGreaterThan(0);
    expect(Math.max(...steps)).toBeLessThan(2 / shares.length);
    // The next one begins with the whole time again.
    expect(waitShare(world)).toBe(1);
  });

  it('can be started during the break, for the least bonus', () => {
    const world = createWorld(withBreak, 1);
    playWave(world);
    run(world, 2.5);
    const { money } = world;
    expect(canStartWave(world)).toBe(true);
    expect(world.startWait).toBe(0);
    expect(applyCommand(world, { type: 'startWave' })).toEqual([
      { type: 'waveStarted', wave: 2, bonus: 1 },
    ]);
    expect(world).toMatchObject({ status: 'wave', wave: 2, breakLeft: null, money: money + 1 });
    // That was the last one.
    expect(canStartWave(world)).toBe(false);
  });

  it('do not come closer while the break is paused', () => {
    const world = createWorld(withBreak, 1);
    playWave(world);
    applyCommand(world, { type: 'togglePause' });
    run(world, 20);
    expect(world).toMatchObject({ status: 'ready', paused: true });
    applyCommand(world, { type: 'togglePause' });
    run(world, 5);
    expect(world).toMatchObject({ status: 'wave', wave: 2 });
  });

  it('pay their reward once no dino is left', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), ...noBonus, waveRewards: [40, 50] }, 1);
    const { money } = world;
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    expect(world.money).toBe(money);
    // Both run together from here, so both are paid when the second one ends.
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', wave: 2, money: money + 40 + 50 });
    // The last wave has no reward here.
    playWave(world);
    expect(world).toMatchObject({ status: 'won', money: money + 40 + 50 });
  });

  it('pay nothing when the game is lost', () => {
    const world = createWorld({ ...level([wave(raptor)], 1), waveRewards: [40] }, 1);
    const { money } = world;
    playWave(world);
    expect(world).toMatchObject({ status: 'lost', money });
  });

  it('are only won once all have started and no dino is left', () => {
    const world = createWorld(level([wave(raptor), wave(compy)]), 1);
    playWave(world);
    expect(world).toMatchObject({ status: 'ready', wave: 1, lives: 19 });
    playWave(world);
    expect(world).toMatchObject({ status: 'won', wave: 2, lives: 18 });
    applyCommand(world, { type: 'startWave' });
    expect(world).toMatchObject({ status: 'won', wave: 2 });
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

describe('a paused game', () => {
  it('ignores everything but carrying on', () => {
    const world = createWorld(valleyLevel, 1);
    const tile = { x: 3, y: 3 };
    applyCommand(world, { type: 'buildTower', tower: 'spear', tile });
    applyCommand(world, { type: 'togglePause' });
    const before = snapshot(world);
    expect(before.paused).toBe(true);
    for (const command of [
      { type: 'startWave' },
      { type: 'buildTower', tower: 'spear', tile: { x: 3, y: 1 } },
      { type: 'upgradeTower', id: 1, to: 'huntingParty' },
      { type: 'sellTower', id: 1 },
      { type: 'sendCrew', obstacle: 1 },
      { type: 'callCrewBack' },
    ] as const)
      expect(applyCommand(world, command)).toEqual([]);
    expect(snapshot(world)).toEqual(before);
    applyCommand(world, { type: 'togglePause' });
    applyCommand(world, { type: 'sellTower', id: 1 });
    expect(world.towers).toEqual([]);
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
