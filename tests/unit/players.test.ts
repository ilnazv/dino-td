import { describe, expect, it } from 'vitest';
import { type PlayerName, playAs, playerNames } from '../../scripts/balance/players';
import { judge, targets } from '../../scripts/balance/targets';
import { levels, valleyLevel } from '../../src/data/levels';
import type { EnemyDef } from '../../src/sim/types';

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
    const reached = (name: (typeof playerNames)[number]) =>
      levels
        .flatMap((level) => [1, 2, 3, 4, 5, 6].map((seed) => playAs(name, level, seed)))
        .reduce((sum, { wave, won }) => sum + wave + (won ? 1 : 0), 0);
    const [beginner, casual, experienced] = [
      reached('beginner'),
      reached('casual'),
      reached('experienced'),
    ];
    expect(beginner).toBeLessThan(casual);
    expect(casual).toBeLessThan(experienced);
  });

  // The expert plays whole games here, which takes most of 30 seconds even on a computer with nothing else to do.
  it('expert keeps more lives than the experienced player, over all levels together', {
    timeout: 120_000,
  }, () => {
    // As levels are, both often lose no life at all.
    const tougher = (enemy: EnemyDef) => ({ ...enemy, health: enemy.health * 1.35 });
    const lives = (name: PlayerName) =>
      levels
        .map((level) => {
          const waves = level.waves.map((wave) =>
            wave.map((group) => ({ ...group, enemy: tougher(group.enemy) })),
          );
          return { ...level, waves };
        })
        // One game alone can go either way by luck.
        .flatMap((level) => [1, 2, 3].map((seed) => playAs(name, level, seed).lives))
        .reduce((sum, left) => sum + left, 0);
    expect(lives('expert')).toBeGreaterThan(lives('experienced'));
  });
});

describe('targets', () => {
  it('are set for every level, fall from level to level and rise with skill', () => {
    const rows = levels.map(({ id }) => {
      const row = targets[id];
      if (!row) throw new Error(`No targets for ${id}`);
      return playerNames.map((name) => row[name]);
    });
    const sorted = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b);
    for (const row of rows) expect(row).toEqual(sorted(row));
    playerNames.forEach((_, player) => {
      const falling = rows.map((row) => row[player] ?? 0);
      expect(falling).toEqual(sorted(falling).reverse());
    });
  });

  it('allow for some luck', () => {
    expect([44, 45, 75, 76].map((won) => judge(won, 60))).toEqual([
      'too hard',
      'on target',
      'on target',
      'too easy',
    ]);
  });
});
