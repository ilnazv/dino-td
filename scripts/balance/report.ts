import { formsOf } from '../../src/sim/forms';
import { branchesOf, type Choice, type Strength, taughtChoices } from './branches';
import { type Change, parseChanges } from './changes';
import {
  type ChoiceJob,
  isAlwaysWon,
  type Job,
  type PlanJob,
  type PlayerJob,
  plans,
  SEEDS,
  SHARES,
  type Tried,
  work as workJob,
} from './jobs';
import { levelsAtFirst } from './levels';
import { Memory, type Workers } from './memory';
import { singleKindPlans } from './plans';
import type { Result } from './play';
import { type PlayerName, playerNames } from './players';
import { suggest } from './suggest';
import { describeRange, judge, targets } from './targets';
import { type Trial, workTrial } from './trials';

/** Works on what the main thread sends. This runs in the workers. */
export const work = (job: Job | Trial) => ('tweak' in job ? workTrial(job) : workJob(job));

/** The expert tries out so much that fewer games have to do. */
const EXPERT_SEEDS = 10;
/** A wave is survived if it costs no more lives than this on average. */
const FEW_LIVES = 1;
const CHOICE_SEEDS = 6;
/** Asks for the report on branches. */
const BRANCHES = 'branches';
/** Asks, after `branches`, for only the upgrades that each level teaches. */
const TAUGHT = 'taught';
/** Asks for numbers that bring a level closer to its targets. */
const SUGGEST = 'suggest';
/** Asks to play every game, also those whose results are remembered. */
const FRESH = 'fresh';

/** Works on jobs. The results of `work` are in the order of the jobs. */
interface WorkAll {
  (jobs: readonly PlayerJob[]): Promise<Result[]>;
  (jobs: readonly PlanJob[]): Promise<(readonly Tried[])[]>;
  (jobs: readonly ChoiceJob[]): Promise<Strength[]>;
}
type Versions = readonly (readonly Change[])[];
/** The levels to report on, with their places in the list of all levels. */
type Shown = readonly { readonly def: (typeof levelsAtFirst)[number]; readonly level: number }[];

/** Takes all `kind=id` out of the arguments. Returns the ids, or all known ones if there are none. */
function pick(args: string[], kind: string, known: readonly string[]): readonly string[] {
  const picked = args.filter((arg) => arg.startsWith(`${kind}=`));
  for (const arg of picked) args.splice(args.indexOf(arg), 1);
  const ids = picked.map((arg) => arg.slice(kind.length + 1));
  const unknown = ids.find((id) => !known.includes(id));
  if (unknown !== undefined)
    throw new Error(`'${unknown}' is not a ${kind}. There are ${known.join(', ')}`);
  return ids.length > 0 ? ids : known;
}

/** Takes `name=number` out of the arguments, if it is there. */
function takeNumber(args: string[], name: string): number | undefined {
  const index = args.findIndex((arg) => arg.startsWith(`${name}=`));
  if (index < 0) return undefined;
  const value = Number(args.splice(index, 1)[0]?.slice(name.length + 1));
  if (!(value > 0)) throw new Error(`${name} should be a number above 0`);
  return value;
}

/** Takes this word out of the arguments, and says whether it was there. */
function take(args: string[], word: string): boolean {
  const index = args.indexOf(word);
  if (index >= 0) args.splice(index, 1);
  return index >= 0;
}

/**
 * Prints how each simulated player and each building plan does over several games of every level. With
 * changed numbers, such as `triceratops.health=200`, it shows the results before and after the change. With
 * `branches` it compares the branches of each tower instead, and with `branches taught` the upgrades that each level teaches. `level=spiral` picks a level, and `tower=tarSprayer` a tower
 * whose branches to compare. With `suggest` it looks for better numbers for the levels.
 */
export async function report(texts: readonly string[], workers: Workers): Promise<void> {
  const args = [...texts];
  const memory = new Memory(take(args, FRESH));
  const workAll = ((jobs) => memory.workAll(jobs, workers)) as WorkAll;
  const ids = pick(
    args,
    'level',
    levelsAtFirst.map(({ id }) => id),
  );
  const shown = levelsAtFirst.flatMap((def, level) =>
    ids.includes(def.id) ? [{ def, level }] : [],
  );
  const compares = take(args, BRANCHES);
  const onlyTaught = compares && take(args, TAUGHT);
  const towers = compares
    ? pick(
        args,
        'tower',
        levelsAtFirst[0].towers.map(({ id }) => id),
      )
    : [];
  const suggests = take(args, SUGGEST);
  const minutes = suggests ? takeNumber(args, 'minutes') : undefined;
  // No level has every kind of dino, so their waves are put together to know them all.
  const waves = levelsAtFirst.flatMap((level) => level.waves);
  const changes = parseChanges(args, { ...levelsAtFirst[0], waves });
  if (suggests) {
    for (const { level } of shown) await suggest(level, changes, workers, minutes);
    return;
  }
  const versions = changes.length > 0 ? [[], changes] : [[]];
  if (changes.length > 0) console.log('Results are shown before → after the changes.\n');
  if (onlyTaught) await reportTaught(shown, versions, workAll);
  else if (compares) await reportBranches(shown, towers, versions, workAll);
  else {
    await reportPlayers(shown, versions, workAll);
    await reportPlans(shown, versions, workAll);
  }
  console.log(`\n${memory.summary}`);
}

/** What to measure on a level. The first choice should have no upgrades. */
interface Measured {
  readonly level: number;
  readonly choices: readonly Choice[];
}
/** The steps beaten on average. */
type StrengthOf = (level: number, choice: Choice, changes: readonly Change[]) => number;

async function measure(
  measured: readonly Measured[],
  versions: Versions,
  workAll: WorkAll,
): Promise<StrengthOf> {
  const jobsFor = (pick: (choices: readonly Choice[]) => readonly Choice[]) =>
    measured.flatMap(({ level, choices }) =>
      versions.flatMap((changes) =>
        pick(choices).flatMap((choice) =>
          Array.from(
            { length: CHOICE_SEEDS },
            (_, seed): ChoiceJob => ({ choice, level, changes, seed, skipped: 0 }),
          ),
        ),
      ),
    );
  const without = jobsFor((choices) => choices.slice(0, 1));
  const base = await workAll(without);
  // What is won without losing a life and without upgrades is a sure win with some. One step less, to be safe.
  const skipped = ({ level, changes, seed }: ChoiceJob) => {
    const same = without.findIndex(
      (job) => job.level === level && job.changes === changes && job.seed === seed,
    );
    return Math.max(0, (base[same]?.sureWins ?? 0) - 1);
  };
  const upgraded = jobsFor((choices) => choices.slice(1)).map((job) => ({
    ...job,
    skipped: skipped(job),
  }));
  const jobs = [...without, ...upgraded];
  const results = [...base, ...(await workAll(upgraded))];
  return (level, choice, changes) => {
    const own = results.filter((_, i) => {
      const job = jobs[i];
      return job?.choice === choice && job.level === level && job.changes === changes;
    });
    return own.reduce((sum, { steps }) => sum + steps, 0) / own.length;
  };
}

async function reportTaught(shown: Shown, versions: Versions, workAll: WorkAll): Promise<void> {
  const measured = shown
    .map(({ def, level }) => ({ def, level, choices: taughtChoices(def) }))
    .filter(({ choices }) => choices.length > 0);
  const strengthOf = await measure(measured, versions, workAll);
  console.log(
    'Taught upgrades: how many steps of ever tougher dinos an expert beats with only these upgrades.',
  );
  console.log(`An average of ${CHOICE_SEEDS} games each.`);
  for (const { def, level, choices } of measured) {
    console.log(`\n${def.name}`);
    console.table(
      choices.map((choice) => ({
        upgrades: choice.name,
        steps: versions.map((changes) => strengthOf(level, choice, changes).toFixed(1)).join(' → '),
      })),
    );
  }
}

async function reportBranches(
  shown: Shown,
  towers: readonly string[],
  versions: Versions,
  workAll: WorkAll,
): Promise<void> {
  const branches = branchesOf(levelsAtFirst[0].towers).filter(
    ({ tower }) => tower === null || towers.includes(tower),
  );
  const isLocked = ({ upgrades: [first = ''] }: Choice, level: number) =>
    levelsAtFirst[level]?.locks?.some(({ upgrade }) => upgrade === first) ?? false;
  const measured = shown.map(({ level }) => ({
    level,
    choices: branches.filter((branch) => !isLocked(branch, level)),
  }));
  const strengthOf = await measure(measured, versions, workAll);

  console.log(
    'Branches: how many steps of ever tougher dinos an expert beats who may only upgrade one',
  );
  console.log(
    `tower, along one branch. An average of ${CHOICE_SEEDS} games each. A star marks the tower's best.`,
  );
  console.table(
    branches.map((branch) => {
      const { tower, name } = branch;
      const cell = (level: number) => {
        if (isLocked(branch, level)) return 'locked';
        return versions
          .map((changes) => {
            const strength = strengthOf(level, branch, changes);
            const beats = (rival: Choice) =>
              isLocked(rival, level) || strengthOf(level, rival, changes) <= strength;
            const isBest =
              tower !== null && branches.every((rival) => rival.tower !== tower || beats(rival));
            return `${strength.toFixed(1)}${isBest ? ' *' : ''}`;
          })
          .join(' → ');
      };
      return {
        tower: tower ?? '',
        branch: name,
        ...Object.fromEntries(shown.map(({ def, level }) => [def.name, cell(level)])),
      };
    }),
  );
}

async function reportPlayers(shown: Shown, versions: Versions, workAll: WorkAll): Promise<void> {
  const seedsOf = (player: PlayerName) => (player === 'expert' ? EXPERT_SEEDS : SEEDS);
  // The expert's games take longest, so they come first to keep every processor core busy to the end.
  const jobs = [...playerNames]
    .reverse()
    .flatMap((player) =>
      shown.flatMap(({ level }) =>
        versions.flatMap((changes) =>
          Array.from({ length: seedsOf(player) }, (_, seed) => ({ player, level, changes, seed })),
        ),
      ),
    );
  const results = await workAll(jobs);

  console.log(`Players: share of ${SEEDS} games won, or ${EXPERT_SEEDS} for the expert.`);
  console.table(
    shown.map(({ def: { id, name }, level }) => {
      const cell = (player: PlayerName) => {
        const shares = versions.map((changes) => {
          const games = results.filter((_, i) => {
            const job = jobs[i];
            return job?.player === player && job.level === level && job.changes === changes;
          });
          return Math.round((100 * wins(games)) / games.length);
        });
        const target = targets[id]?.[player];
        const won = shares.map((share) => `${share}%`).join(' → ');
        if (target === undefined) return won;
        return `${won} (target ${describeRange(target)}): ${judge(shares.at(-1) ?? 0, target)}`;
      };
      return {
        level: name,
        ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
      };
    }),
  );

  const counts = [
    { title: 'Objects cleared', of: ({ cleared }: Result) => cleared, on: shown },
    {
      title: 'Towers on rock ledges',
      of: ({ onLedges }: Result) => onLedges,
      on: shown.filter(({ def }) => def.map.ledges),
    },
  ];
  for (const { title, of, on } of counts) {
    if (on.length === 0) continue;
    console.log(`\n${title} per game on average.`);
    console.table(
      on.map(({ def: { name }, level }) => {
        const cell = (player: PlayerName) =>
          versions
            .map((changes) => {
              const games = results.filter((_, i) => {
                const job = jobs[i];
                return job?.player === player && job.level === level && job.changes === changes;
              });
              return (games.reduce((sum, game) => sum + of(game), 0) / games.length).toFixed(1);
            })
            .join(' → ');
        return {
          level: name,
          ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
        };
      }),
    );
  }

  console.log('\nUpgrades bought per game on average, over these levels.');
  const upgrades = levelsAtFirst[0].towers.flatMap((tower) => formsOf(tower).slice(1));
  console.table(
    upgrades.map(({ id, name }) => {
      const cell = (player: PlayerName) =>
        versions
          .map((changes) => {
            const games = results.filter(
              (_, i) => jobs[i]?.player === player && jobs[i]?.changes === changes,
            );
            const bought = games.flatMap((game) => game.upgrades).filter((each) => each === id);
            return (bought.length / games.length).toFixed(1);
          })
          .join(' → ');
      return {
        upgrade: name,
        ...Object.fromEntries(playerNames.map((player) => [player, cell(player)])),
      };
    }),
  );
}

async function reportPlans(shown: Shown, versions: Versions, workAll: WorkAll): Promise<void> {
  const jobs = shown.flatMap(({ level }) =>
    plans.flatMap((_, plan) =>
      // One kind of tower loses even with all the money.
      (isMixed(plan) ? [false, true] : [false]).flatMap((search) =>
        versions.map((changes) => ({ level, plan, search, changes })),
      ),
    ),
  );
  const results = await workAll(jobs);

  console.log(`\nBuilding plans: ${SEEDS} games each, on the best tiles and spending at once.`);
  console.log(
    'Money needed: the smallest share of the money earned with which a plan still always wins, or gets',
  );
  console.log(
    `through a wave losing at most ${FEW_LIVES} life. The lower, the more money is to spare.`,
  );
  const games = jobs.flatMap((job, i) =>
    (results[i] ?? []).map((tried): Games => ({ ...job, ...tried })),
  );
  shown.forEach(({ def: { name, waves }, level }) => {
    /** Shows a number for each version of the game, before and after the changes. */
    const cell = (show: (games: readonly Games[]) => number | string) =>
      versions
        .map((changes) => show(games.filter((g) => g.level === level && g.changes === changes)))
        .join(' → ');
    console.log(`\n${name}`);
    console.table(
      plans.map((plan, index) => {
        const own = (games: readonly Games[]) => games.filter((g) => g.plan === index);
        const withAll = (show: (results: readonly Result[]) => number) =>
          cell((games) => show(own(games).find(({ share }) => share === 1)?.results ?? []));
        return {
          plan: plan.name,
          won: withAll(wins),
          'lives left': withAll(averageOf('lives')),
          'last wave': withAll(averageOf('wave')),
          'money needed': cell((games) => smallestShare(own(games), isAlwaysWon)),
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

type Games = PlanJob & Tried;

const isMixed = (plan: number) => plan >= singleKindPlans.length;

/** The smallest share of the money with which some plan did well enough. */
function smallestShare(
  games: readonly Games[],
  wellEnough: (results: readonly Result[]) => boolean,
): string {
  const shares = games.filter(({ results }) => wellEnough(results)).map(({ share }) => share);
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
