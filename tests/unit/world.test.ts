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

/** Its waves do not start by themselves while a test plays one. */
function level(waves: readonly WaveDef[], startingLives = 20): LevelDef {
  const waveBreakSeconds = 1000;
  return { ...valleyLevel, approach: 0, waves, waveRewards: [], startingLives, waveBreakSeconds };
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

  it('start by themselves some time after the last dino came out, without a bonus', () => {
    const group = { enemy: raptor, count: 3, start: 1, interval: 2 };
    const world = createWorld({ ...withBreak, waves: [[group], wave(raptor)] }, 1);
    applyCommand(world, { type: 'startWave' });
    const { money } = world;
    // The last one comes after 5 seconds, and the break takes 5 more.
    run(world, 9.9);
    expect(world).toMatchObject({ status: 'wave', wave: 1 });
    run(world, 0.1);
    // Dinos of the first wave are still walking.
    expect(world).toMatchObject({ status: 'wave', wave: 2, money });
    expect(world.enemies.length).toBeGreaterThan(0);
    // Nothing follows the last wave.
    while (world.status === 'wave') stepWorld(world);
    run(world, 20);
    expect(world).toMatchObject({ status: 'won', wave: 2, nextWaveIn: null });
  });

  it('come just as soon when the dinos are defeated early', () => {
    const stepsUntilNext = (defeats: boolean) => {
      const world = createWorld(withBreak, 1);
      applyCommand(world, { type: 'startWave' });
      let steps = 0;
      const shares: number[] = [];
      for (; world.wave === 1; steps++) {
        stepWorld(world);
        if (defeats && steps === 60) world.enemies = [];
        if (world.wave === 1) shares.push(waitShare(world));
      }
      return { steps, shares };
    };
    expect(stepsUntilNext(true)).toEqual(stepsUntilNext(false));
  });

  it('pay a bonus when started early, which falls from the most to the least', () => {
    const world = createWorld(withBreak, 1);
    expect(earlyStartBonus(world)).toBe(0);
    applyCommand(world, { type: 'startWave' });
    expect(world.money).toBe(withBreak.startingMoney);

    const bonuses: number[] = [];
    while (world.wave === 1) {
      bonuses.push(earlyStartBonus(world));
      stepWorld(world);
    }
    expect(bonuses[0]).toBe(20);
    expect(bonuses.at(-1)).toBe(1);
    expect(bonuses).toEqual([...bonuses].sort((a, b) => b - a));
    expect(new Set(bonuses).size).toBe(20);
  });

  it('pay the bonus that was shown, and then offer the most again', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), waveBreakSeconds: 8 }, 1);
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

  it('come closer evenly', () => {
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
    const steps = shares.slice(1).map((share, i) => (shares[i] ?? 0) - share);
    expect(Math.min(...steps)).toBeCloseTo(1 / shares.length);
    expect(Math.max(...steps)).toBeCloseTo(1 / shares.length);
    // The next one begins with the whole time again.
    expect(waitShare(world)).toBe(1);
  });

  it('can still be started once the map is clear', () => {
    const world = createWorld({ ...withBreak, waveBreakSeconds: 40 }, 1);
    playWave(world);
    run(world, 2.5);
    expect(world).toMatchObject({ status: 'ready', startWait: 0 });
    const { money } = world;
    const bonus = earlyStartBonus(world);
    expect(bonus).toBeGreaterThan(1);
    expect(bonus).toBeLessThan(20);
    expect(applyCommand(world, { type: 'startWave' })).toEqual([
      { type: 'waveStarted', wave: 2, bonus },
    ]);
    expect(world).toMatchObject({ status: 'wave', wave: 2, money: money + bonus });
    // That was the last one.
    expect(canStartWave(world)).toBe(false);
    expect(world.nextWaveIn).toBeNull();
  });

  it('do not come closer while the game is paused', () => {
    const world = createWorld(withBreak, 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 2);
    applyCommand(world, { type: 'togglePause' });
    run(world, 20);
    expect(world).toMatchObject({ wave: 1, paused: true });
    applyCommand(world, { type: 'togglePause' });
    run(world, 2.9);
    expect(world.wave).toBe(1);
    run(world, 0.1);
    expect(world.wave).toBe(2);
  });

  it('pay their reward once none of their own dinos is left', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), ...noBonus, waveRewards: [40, 50] }, 1);
    const { money } = world;
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    applyCommand(world, { type: 'startWave' });
    run(world, 1);
    expect(world).toMatchObject({ money, wavesEnded: 0 });
    // The dino of the second wave is still walking.
    world.enemies = world.enemies.filter((enemy) => enemy.wave === 2);
    expect(stepWorld(world)).toEqual([{ type: 'waveEnded', wave: 1, reward: 40 }]);
    expect(world).toMatchObject({ status: 'wave', money: money + 40 });
    while (world.status === 'wave') stepWorld(world);
    expect(world).toMatchObject({ status: 'ready', money: money + 40 + 50 });
    // The last wave has no reward here.
    playWave(world);
    expect(world).toMatchObject({ status: 'won', money: money + 40 + 50 });
  });

  it('wait for those before them to end', () => {
    const waves = [wave(raptor), wave(raptor), wave(raptor)];
    const world = createWorld({ ...level(waves), ...noBonus, waveRewards: [40, 50] }, 1);
    applyCommand(world, { type: 'startWave' });
    applyCommand(world, { type: 'startWave' });
    stepWorld(world);
    world.enemies = world.enemies.filter((enemy) => enemy.wave === 1);
    expect(stepWorld(world)).toEqual([]);
    world.enemies = [];
    expect(stepWorld(world)).toEqual([{ type: 'waveEnded', wave: 2, reward: 90 }]);
  });

  it('pay nothing when the game is lost', () => {
    const world = createWorld({ ...level([wave(raptor)], 1), waveRewards: [40] }, 1);
    const { money } = world;
    playWave(world);
    expect(world).toMatchObject({ status: 'lost', money, nextWaveIn: null });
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
