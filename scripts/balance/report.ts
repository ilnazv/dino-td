import { levels } from '../../src/data/levels';
import { type Change, parseChanges, withChanges } from './changes';
import { mixedPlans, singleKindPlans } from './plans';
import { type Player, play, type Result } from './play';

const SEEDS = 20;
const plans = [...singleKindPlans, ...mixedPlans];
const players: readonly Player[] = ['careful', 'casual'];

/** One plan played by one kind of player on one level, over several games. Sent to a worker as plain data. */
interface Job {
  readonly level: number;
  readonly plan: number;
  readonly player: Player;
  readonly changes: readonly Change[];
}

/** Plays a job's games. This runs in the workers. */
export function playJob({ level, plan, player, changes }: Job): Result[] {
  const [levelDef, planDef] = [levels[level], plans[plan]];
  if (!levelDef || !planDef) throw new Error(`No level ${level} or plan ${plan}`);
  const changed = withChanges(levelDef, changes);
  return Array.from({ length: SEEDS }, (_, seed) => play(changed, planDef, seed, player));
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
  const jobs = levels.flatMap((_, level) =>
    plans.flatMap((_, plan) =>
      players.flatMap((player) => versions.map((changes) => ({ level, plan, player, changes }))),
    ),
  );
  const results = await playAll(jobs);

  console.log(
    `${SEEDS} games for each plan and player${changes.length > 0 ? ', before → after' : ''}`,
  );
  console.log(
    'Careful: best tiles, spends at once. Casual: fair tiles, builds only between waves.',
  );
  levels.forEach(({ name }, level) => {
    const rows = plans.map((plan, index) => {
      const cell = (player: Player, show: (results: readonly Result[]) => number) =>
        results
          .filter((_, i) => {
            const job = jobs[i];
            return job?.level === level && job.plan === index && job.player === player;
          })
          .map(show)
          .join(' → ');
      return {
        plan: plan.name,
        'careful won': cell('careful', wins),
        'lives left': cell('careful', averageOf('lives')),
        'casual won': cell('casual', wins),
        'casual lives left': cell('casual', averageOf('lives')),
        'casual last wave': cell('casual', averageOf('wave')),
      };
    });
    console.log(`\n${name}`);
    console.table(rows);
  });
}

const wins = (results: readonly Result[]) => results.filter(({ won }) => won).length;

const averageOf = (field: 'lives' | 'wave') => (results: readonly Result[]) =>
  Math.round((results.reduce((sum, result) => sum + result[field], 0) / results.length) * 10) / 10;
