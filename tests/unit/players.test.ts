import { describe, expect, it } from 'vitest';
import type { Result } from '../../scripts/balance/play';
import { type PlayerName, playAs, playerNames } from '../../scripts/balance/players';
import { judge, targets } from '../../scripts/balance/targets';
import { startWorkers } from '../../scripts/balance/workers';
import { levels, spiralLevel, valleyLevel } from '../../src/data/levels';

/** Only the first waves, as the expert takes long to think. */
const short = { ...valleyLevel, waves: valleyLevel.waves.slice(0, 5) };

// Each test plays several whole games, which can take a while on a busy computer.
describe('simulated players', { timeout: 30_000 }, () => {
  it.each(playerNames)('%s plays the same game again with the same seed', (name) => {
    const once = playAs(name, short, 3);
    expect(playAs(name, short, 3)).toEqual(once);
    expect(once.waves.length).toBe(once.wave);
  });

  it('get further the more skilled they are', () => {
    /** How far they get on average. The weaker two are close, so they need many games, and are quick. */
    const reached = (name: (typeof playerNames)[number], games: number) =>
      levels
        .flatMap((level) => Array.from({ length: games }, (_, seed) => playAs(name, level, seed)))
        .reduce((sum, { wave, won }) => sum + wave + (won ? 1 : 0), 0) / games;
    const [beginner, casual, experienced] = [
      reached('beginner', 20),
      reached('casual', 20),
      reached('experienced', 5),
    ];
    expect(beginner).toBeLessThan(casual);
    expect(casual).toBeLessThan(experienced);
  });

  // The expert plays whole games here. That takes long, so workers play them side by side.
  it('expert keeps more lives than the experienced player on Spiral with so little money that that one loses some', {
    timeout: 120_000,
  }, async () => {
    const level = levels.indexOf(spiralLevel);
    const changes = [{ target: 'level', field: 'startingMoney', value: 80 }];
    // One game alone can go either way by luck.
    const jobs = (['expert', 'experienced'] as const).flatMap((player) =>
      [1, 2, 3, 4, 5].map((seed) => ({ player, level, seed, changes })),
    );
    const lives: number[] = [];
    const pool = await startWorkers();
    try {
      await pool.workAll(jobs, (index, result) => {
        lives[index] = (result as Result).lives;
      });
    } finally {
      await pool.stop();
    }
    const total = (player: PlayerName) =>
      jobs.reduce((sum, job, i) => sum + (job.player === player ? (lives[i] ?? Number.NaN) : 0), 0);
    expect(total('expert')).toBeGreaterThan(total('experienced'));
  });
});

describe('targets', () => {
  it('are set for every level, fall from level to level and rise with skill', () => {
    const rows = levels.map(({ id }) => {
      const row = targets[id];
      if (!row) throw new Error(`No targets for ${id}`);
      return playerNames.map((name) => row[name]);
    });
    for (const [least, most] of rows.flat()) expect(least).toBeLessThan(most);
    const sorted = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b);
    for (const end of [0, 1]) {
      const ends = rows.map((row) => row.map((range) => range[end] ?? 0));
      for (const row of ends) expect(row).toEqual(sorted(row));
      playerNames.forEach((_, player) => {
        const falling = ends.map((row) => row[player] ?? 0);
        expect(falling).toEqual(sorted(falling).reverse());
      });
    }
  });

  it('are met anywhere in their range', () => {
    expect([44, 45, 75, 76].map((won) => judge(won, [45, 75]))).toEqual([
      'too hard',
      'on target',
      'on target',
      'too easy',
    ]);
  });
});
