import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
} from 'node:fs';
import { describeJob, type Job } from './jobs';
import type { Trial } from './trials';

/** Shares jobs out over the workers, and hands over each result with the job's place in the list. */
export type Workers = (
  jobs: readonly (Job | Trial)[],
  onResult: (index: number, result: unknown) => void,
) => Promise<void>;

const FOLDER = 'node_modules/.cache/balance/results';
/** Results of other versions of the code are kept this long, for going back to another branch. */
const DAYS_KEPT = 14;
/** Code that does not change how a game goes. The rest counts, new files too. */
const NOT_RULES = [
  'changes.ts',
  'memory.ts',
  'plans.ts',
  'report.ts',
  'run.js',
  'suggest.ts',
  'targets.ts',
  'trials.ts',
  'worker.js',
  'workers.ts',
];

/** The files with the rules of the game and with how the simulated players play. */
export function ruleFiles(): string[] {
  const inFolder = (folder: string) =>
    readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .map((name) => `${folder}/${name.replaceAll('\\', '/')}`)
      .filter((file) => /\.[jt]s$/.test(file));
  const players = inFolder('scripts/balance').filter(
    (file) => !NOT_RULES.some((name) => file === `scripts/balance/${name}`),
  );
  return [...inFolder('src/sim'), ...players].sort();
}

const hash = (texts: readonly string[]) => {
  const sum = createHash('sha256');
  for (const text of texts) sum.update(text).update('\0');
  return sum.digest('hex').slice(0, 32);
};

/**
 * Remembers the results of jobs from one run to the next. Results are kept apart for each version of the rules, and
 * each is found by everything else that decides how its games go, so none is used after something changed.
 */
export class Memory {
  private readonly results = new Map<string, unknown>();
  private readonly file: string;
  private asked = 0;
  private played = 0;

  /** With `isFresh` it forgets what it knows, and learns it again. */
  constructor(isFresh = false, folder = FOLDER, files = ruleFiles()) {
    const code = files.flatMap((file) => [file, readFileSync(file, 'utf8')]);
    this.file = `${folder}/${hash([process.version, ...code])}.jsonl`;
    mkdirSync(folder, { recursive: true });
    if (existsSync(this.file)) {
      if (!isFresh) this.read();
      utimesSync(this.file, new Date(), new Date());
    }
    for (const name of readdirSync(folder)) {
      const age = Date.now() - statSync(`${folder}/${name}`).mtimeMs;
      if (age > DAYS_KEPT * 24 * 60 * 60 * 1000) rmSync(`${folder}/${name}`);
    }
  }

  /** Works on the jobs whose results are not known yet. The results are in the order of the jobs. */
  async workAll(jobs: readonly Job[], workers: Workers): Promise<unknown[]> {
    const keys = jobs.map((job) => hash([describeJob(job)]));
    const missing = new Map<string, Job>();
    jobs.forEach((job, i) => {
      const key = keys[i] ?? '';
      if (!this.results.has(key)) missing.set(key, job);
    });
    this.asked += jobs.length;
    this.played += missing.size;
    const missingKeys = [...missing.keys()];
    await workers([...missing.values()], (index, result) => {
      const key = missingKeys[index] ?? '';
      this.results.set(key, result);
      // At once, so that nothing is lost when someone stops the command.
      appendFileSync(this.file, `${JSON.stringify([key, result])}\n`);
    });
    return keys.map((key) => this.results.get(key));
  }

  get summary(): string {
    return `Played ${this.played} of ${this.asked} sets of games. The other results were known already.`;
  }

  private read(): void {
    for (const line of readFileSync(this.file, 'utf8').split('\n')) {
      try {
        const [key, result] = JSON.parse(line);
        this.results.set(key, result);
      } catch {
        // The last line can be cut off if someone stopped the command.
      }
    }
  }
}
