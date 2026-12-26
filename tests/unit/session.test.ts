import { describe, expect, it } from 'vitest';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower } from '../../src/data/towers';
import { saveWorld } from '../../src/sim/save';
import { GameSession } from '../../src/sim/session';
import { STEP_SECONDS } from '../../src/sim/time';
import type { Command, World } from '../../src/sim/world';

/** Which command to give before which turn. */
type Script = ReadonlyMap<number, Command>;

const startWave: Command = { type: 'startWave' };
const togglePause: Command = { type: 'togglePause' };
const build = (tower: string, x: number, y: number): Command => ({
  type: 'buildTower',
  tower,
  tile: { x, y },
});

// A turn is a slice of time, of a length that does not line up with steps.
const SLICES = [0.007, 0.033, 0.25, 0.0166, 1.3, 0.001, 0.1];
const TURNS = 600;

const first: Script = new Map([
  [0, build(spearThrower.id, 3, 3)],
  [1, startWave],
  [40, togglePause],
  [60, togglePause],
  [300, startWave],
]);
const second: Script = new Map([
  [3, build(catapult.id, 5, 5)],
  [10, startWave],
  [200, build(spearThrower.id, 2, 1)],
  [400, startWave],
]);

function takeTurn(session: GameSession, script: Script, turn: number): void {
  const command = script.get(turn);
  if (command) session.apply(command);
  session.advance(SLICES[turn % SLICES.length] ?? 0);
}

function playAlone(seed: number, script: Script): GameSession {
  const session = new GameSession(valleyLevel, seed);
  for (let turn = 0; turn < TURNS; turn++) takeTurn(session, script, turn);
  return session;
}

/** Everything that decides how a game goes on, as plain data. */
const saved = (session: GameSession) => saveWorld(session.world as World);

/** A game with a wave running and a tower to fight it. */
function started(seed: number): GameSession {
  const session = new GameSession(valleyLevel, seed);
  session.apply(build(spearThrower.id, 3, 3));
  session.apply(startWave);
  return session;
}

describe('game sessions', () => {
  it('each go as they would alone when two are played side by side', () => {
    const one = new GameSession(valleyLevel, 1);
    const other = new GameSession(valleyLevel, 2);
    for (let turn = 0; turn < TURNS; turn++) {
      takeTurn(one, first, turn);
      takeTurn(other, second, turn);
    }

    expect(one.world.towers).toHaveLength(1);
    expect(other.world.towers).toHaveLength(2);
    expect(saved(one)).toEqual(saved(playAlone(1, first)));
    expect(saved(other)).toEqual(saved(playAlone(2, second)));
    expect(one.blend).toBe(playAlone(1, first).blend);
    expect(saved(one)).not.toEqual(saved(other));
  });

  it('play the same however the time is sliced', () => {
    // Ending between two steps keeps rounding from deciding how many there are.
    const total = 600.5 * STEP_SECONDS;
    const whole = started(1);
    whole.advance(total);
    const sliced = started(1);
    for (let i = 0; i < 1000; i++) sliced.advance(total / 1000);

    expect(sliced.world.waveStep).toBe(600);
    expect(saved(sliced)).toEqual(saved(whole));
    expect(sliced.blend).toBeCloseTo(0.5);
    expect(whole.blend).toBeCloseTo(0.5);
  });

  it('go exactly the same at every speed', () => {
    const [normal, ...faster] = [1, 2, 3].map((speed) => {
      const session = started(1);
      const frame = 0.7 * STEP_SECONDS * speed;
      const events = [];
      while (session.world.waveStep < 600) {
        // The last frame of a faster game may be shorter, to end on the same step.
        const left = (600.5 - session.world.waveStep - session.blend) * STEP_SECONDS;
        events.push(...session.advance(Math.min(frame, left)));
      }
      return { saved: saved(session), events };
    });

    expect(normal?.saved.waveStep).toBe(600);
    for (const game of faster) expect(game).toEqual(normal);
  });

  it('say how far they are between two steps', () => {
    const session = started(1);
    session.advance(2.25 * STEP_SECONDS);
    expect(session.world.waveStep).toBe(2);
    expect(session.blend).toBeCloseTo(0.25);
    session.advance(0.5 * STEP_SECONDS);
    expect(session.world.waveStep).toBe(2);
    expect(session.blend).toBeCloseTo(0.75);
    session.advance(0.5 * STEP_SECONDS);
    expect(session.world.waveStep).toBe(3);
    expect(session.blend).toBeCloseTo(0.25);
  });

  it('keep their place between two steps while paused', () => {
    const session = started(1);
    session.advance(2.25 * STEP_SECONDS);
    session.apply(togglePause);
    session.advance(10);
    expect(session.world.waveStep).toBe(2);
    expect(session.blend).toBeCloseTo(0.25);
    session.apply(togglePause);
    session.advance(STEP_SECONDS);
    expect(session.world.waveStep).toBe(3);
    expect(session.blend).toBeCloseTo(0.25);
  });

  it('do not count the time before the first wave, but that of the breaks after it', () => {
    const session = new GameSession(valleyLevel, 1);
    session.advance(10.5 * STEP_SECONDS);
    expect(session.world.waveStep).toBe(0);
    expect(session.blend).toBe(0);
    session.apply(startWave);
    while (session.world.status === 'wave') session.advance(STEP_SECONDS);
    expect(session.world).toMatchObject({ status: 'ready', wave: 1 });
    session.advance(valleyLevel.waveBreakSeconds + 0.5);
    expect(session.world).toMatchObject({ status: 'wave', wave: 2 });
    expect(session.world.waveStep).toBeGreaterThan(20);
  });

  it('restart with a new seed and no time left over', () => {
    const session = started(1);
    session.advance(100.5 * STEP_SECONDS);
    session.restart(2);
    expect(saved(session)).toEqual(saved(new GameSession(valleyLevel, 2)));
    expect(session.blend).toBe(0);
  });

  it('can be stepped one step at a time, without a clock', () => {
    const stepped = started(1);
    const advanced = started(1);
    for (let i = 0; i < 600; i++) {
      stepped.step();
      advanced.advance(STEP_SECONDS);
    }

    expect(stepped.world.waveStep).toBe(600);
    expect(saved(stepped)).toEqual(saved(advanced));
  });
});

describe('what a session reports', () => {
  const waveStarted = { type: 'waveStarted', wave: 1, bonus: 0 };

  it('includes what commands caused, and is handed out once', () => {
    const advanced = started(1);
    const tower = { id: 1, def: spearThrower };
    expect(advanced.advance(0)).toEqual([{ type: 'towerBuilt', tower }, waveStarted]);
    expect(advanced.advance(0)).toEqual([]);

    const stepped = started(1);
    expect(stepped.step()).toContainEqual(waveStarted);
    expect(stepped.step()).not.toContainEqual(waveStarted);
  });

  it('is everything since the last time, however many steps that was', () => {
    const whole = started(1);
    const sliced = started(1);
    const events = whole.advance(600.5 * STEP_SECONDS);
    const pieces = Array.from({ length: 1000 }, () =>
      sliced.advance((600.5 * STEP_SECONDS) / 1000),
    ).flat();

    expect(events.map(({ type }) => type)).toContain('shotFired');
    expect(pieces).toEqual(events);
    expect(whole.advance(0)).toEqual([]);
  });

  it('drops what was not handed out when it restarts', () => {
    const session = started(1);
    session.restart(2);
    expect(session.advance(0)).toEqual([]);
  });
});
