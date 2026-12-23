import { levels } from '../../src/data/levels';
import { type Change, parseChanges, withChanges } from './changes';
import { mixedPlans, singleKindPlans } from './plans';
import { type Player, play, type Result } from './play';

const SEEDS = 20;
/** Shares of the money earned that a careful player tries to get by with, over a few games each. */
const SHARES = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
const SHARE_SEEDS = 3;
/** A wave is survived if it costs no more lives than this on average. */
const FEW_LIVES = 1;
const plans = [...singleKindPlans, ...mixedPlans];
const players: readonly Player[] = ['careful', 'casual'];

/** One plan played by one kind of player on one level, over several games. Sent to a worker as plain data. */
interface Job {
  readonly level: number;
  readonly plan: number;
  readonly player: Player;
  /** The share of the money earned that is spent. */
  readonly share: number;
  readonly changes: readonly Change[];
}

/** Plays a job's games. This runs in the workers. */
export function playJob({ level, plan, player, share, changes }: Job): Result[] {
  const [levelDef, planDef] = [levels[level], plans[plan]];
  if (!levelDef || !planDef) throw new Error(`No level ${level} or plan ${plan}`);
  const changed = withChanges(levelDef, changes);
  const length = share < 1 ? SHARE_SEEDS : SEEDS;
  return Array.from({ length }, (_, seed) => play(changed, planDef, seed, player, share));
}

/**
 * Prints how each plan does over several games of every level. With changed numbers, such as
 * `triceratops.health=200`, it shows the results before and after the change.
 */
export async function report(
  args: readonly string[],
  playAll: (jobs: readonly Job[]) => Promise<Result[][]>,
): Promise<void> {
  const changes = parseChanges(args, levels[0]);
  const versions = changes.length > 0 ? [[], changes] : [[]];
  const ways = [
    ...players.map((player) => ({ player, share: 1 })),
    ...SHARES.map((share) => ({ player: 'careful' as const, share })),
  ];
  const jobs = levels.flatMap((_, level) =>
    plans.flatMap((_, plan) =>
      ways
        // One kind of tower loses even with all the money.
        .filter(({ share }) => share === 1 || isMixed(plan))
        .flatMap((way) => versions.map((changes) => ({ level, plan, ...way, changes }))),
    ),
  );
  const results = await playAll(jobs);

  console.log(
    `${SEEDS} games for each plan and player${changes.length > 0 ? ', before → after' : ''}`,
  );
  console.log(
    'Careful: best tiles, spends at once. Casual: fair tiles, builds only between waves.',
  );
  console.log(
    'Money needed: the smallest share of the money earned with which a careful player still wins, or gets',
  );
  console.log(
    `through a wave losing at most ${FEW_LIVES} life. The lower, the more money is to spare.`,
  );
  const games = jobs.map((job, i): Games => ({ ...job, results: results[i] ?? [] }));
  levels.forEach(({ name, waves }, level) => {
    /** Shows a number for each version of the game, before and after the changes. */
    const cell = (show: (games: readonly Games[]) => number | string) =>
      versions
        .map((changes) => show(games.filter((g) => g.level === level && g.changes === changes)))
        .join(' → ');
    console.log(`\n${name}`);
    console.table(
      plans.map((plan, index) => {
        const all = (player: Player, show: (results: readonly Result[]) => number) =>
          cell((games) => {
            const own = games.filter((g) => g.plan === index && g.player === player);
            return show(own.find(({ share }) => share === 1)?.results ?? []);
          });
        return {
          plan: plan.name,
          'careful won': all('careful', wins),
          'lives left': all('careful', averageOf('lives')),
          'money needed': cell((games) =>
            smallestShare(
              games.filter((g) => g.plan === index),
              (results) => wins(results) === results.length,
            ),
          ),
          'casual won': all('casual', wins),
          'casual lives left': all('casual', averageOf('lives')),
          'casual last wave': all('casual', averageOf('wave')),
        };
      }),
    );
    console.table(
      waves.map((_, wave) => ({
        wave: wave + 1,
        'money earned before it': cell((games) => mostEarned(games, wave)),
        'money needed by the best mix': cell((games) =>
          smallestShare(
            games.filter(({ plan }) => isMixed(plan)),
            (results) => livesLostIn(results, wave) <= FEW_LIVES,
          ),
        ),
      })),
    );
  });
}

interface Games extends Job {
  readonly results: readonly Result[];
}

const isMixed = (plan: number) => plan >= singleKindPlans.length;

/** The smallest share of the money with which a careful player did well enough with some plan. */
function smallestShare(
  games: readonly Games[],
  wellEnough: (results: readonly Result[]) => boolean,
): string {
  const shares = games
    .filter(({ player, results }) => player === 'careful' && wellEnough(results))
    .map(({ share }) => share);
  if (shares.length === 0) return 'more than all';
  const percent = Math.round(Math.min(...shares) * 100);
  return percent <= Math.round(Math.min(...SHARES) * 100) ? `up to ${percent}%` : `${percent}%`;
}

/** What a player who defeats every dino so far has earned, starting money included. */
function mostEarned(games: readonly Games[], wave: number): number {
  return Math.max(...games.flatMap((g) => g.results.map(({ waves }) => waves[wave]?.earned ?? 0)));
}

/** Lives lost in this wave on average. A game that ended before it counts as losing them all. */
function livesLostIn(results: readonly Result[], wave: number): number {
  const lost = results.map(({ waves }) => waves[wave]?.livesLost ?? Number.POSITIVE_INFINITY);
  return lost.reduce((sum, lives) => sum + lives, 0) / lost.length;
}

const wins = (results: readonly Result[]) => results.filter(({ won }) => won).length;

const averageOf = (field: 'lives' | 'wave') => (results: readonly Result[]) =>
  Math.round((results.reduce((sum, result) => sum + result[field], 0) / results.length) * 10) / 10;
