import { describe, expect, it } from 'vitest';
import type { Change } from '../../scripts/balance/changes';
import type { Result } from '../../scripts/balance/play';
import { type PlayerName, playAs, playerNames } from '../../scripts/balance/players';
import { judge, notBalancedYet, targets, tooLittle } from '../../scripts/balance/targets';
import { startWorkers } from '../../scripts/balance/workers';
import { levels, valleyLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { laterLevels } from '../../src/data/worlds';

/** Only the first waves, as the expert takes long to think. */
const short = { ...valleyLevel, waves: valleyLevel.waves.slice(0, 5) };

interface Game {
  readonly player: PlayerName;
  readonly level: number;
  readonly seed: number;
  readonly changes: readonly Change[];
}

/** Plays whole games side by side, as they take long. */
async function playAll(games: readonly Game[]): Promise<readonly Result[]> {
  const results: Result[] = [];
  // Few, as other tests run at the same time.
  const pool = await startWorkers(3);
  try {
    await pool.workAll(games, (index, result) => {
      results[index] = result as Result;
    });
  } finally {
    await pool.stop();
  }
  return results;
}

// Each test plays several whole games, which can take a while on a busy computer.
describe('simulated players', { timeout: 120_000 }, () => {
  it.each(playerNames)('%s plays the same game again with the same seed', (name) => {
    const once = playAs(name, short, 3);
    expect(playAs(name, short, 3)).toEqual(once);
    expect(once.waves.length).toBe(once.wave);
  });

  it('get further the more skilled they are', async () => {
    // The weaker two are close, so they need many games, and are quick.
    const counts = { beginner: 20, casual: 20, experienced: 5 };
    const games = (['beginner', 'casual', 'experienced'] as const).flatMap((player) =>
      levels.flatMap((_, level) =>
        Array.from({ length: counts[player] }, (_, seed) => ({ player, level, seed, changes: [] })),
      ),
    );
    const results = await playAll(games);
    /** How far they get on average. */
    const reached = (player: keyof typeof counts) =>
      results
        .filter((_, i) => games[i]?.player === player)
        .reduce((sum, { wave, won }) => sum + wave + (won ? 1 : 0), 0) / counts[player];
    expect(results).toHaveLength(games.length);
    expect(reached('beginner')).toBeLessThan(reached('casual'));
    expect(reached('casual')).toBeLessThan(reached('experienced'));
  });

  it('expert keeps more lives than the experienced player, where that one loses some', async () => {
    const level = levels.indexOf(valleyLevel);
    // Raptors so tough that some get through. Without upgrades on Valley, balancing those does not matter here.
    const changes = [{ target: 'raptor', field: 'health', value: 260 }];
    // One game alone can go either way by luck.
    const games = (['expert', 'experienced'] as const).flatMap((player) =>
      [1, 2, 3, 4, 5].map((seed) => ({ player, level, seed, changes })),
    );
    const results = await playAll(games);
    const total = (player: PlayerName) =>
      games.reduce(
        (sum, game, i) => sum + (game.player === player ? (results[i]?.lives ?? Number.NaN) : 0),
        0,
      );
    expect(total('expert')).toBeGreaterThan(total('experienced'));
  });
});

describe('targets', () => {
  it('are waived for no level of the jungle and the river, only for known levels of later worlds', () => {
    const balanced = [...levels, ...riverLevels].map(({ id }) => id);
    expect(notBalancedYet.filter((id) => balanced.includes(id))).toEqual([]);
    const ids = laterLevels.map(({ id }) => id);
    for (const id of notBalancedYet) expect(ids).toContain(id);
  });

  it('are set for every level of the later worlds too, with a share of money that is too little', () => {
    for (const { id } of laterLevels) {
      expect(targets).toHaveProperty(id);
      expect(tooLittle).toHaveProperty(id);
    }
  });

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
