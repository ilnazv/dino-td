import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { describeJob, type Job, plans } from '../../scripts/balance/jobs';
import { Memory, ruleFiles } from '../../scripts/balance/memory';
import { levels } from '../../src/data/levels';

const job: Job = { level: 0, changes: [], player: 'casual', seed: 1 };
const planJob = (name: string, target: string): Job => ({
  level: 0,
  plan: plans.findIndex((plan) => plan.name === name),
  search: false,
  changes: [{ target, field: 'damage', value: 99 }],
});

describe('remembered results', () => {
  let folder = '';
  let rules = '';
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'balance-'));
    rules = join(folder, 'rules.ts');
    writeFileSync(rules, 'one');
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  /** Asks a new memory for the jobs. Returns how many had to be played, and the results. */
  async function ask(jobs: readonly Job[], isFresh = false) {
    let played = 0;
    const memory = new Memory(isFresh, join(folder, 'results'), [rules]);
    const results = await memory.workAll(jobs, async (missing, onResult) => {
      played = missing.length;
      missing.forEach((one, i) => {
        onResult(i, JSON.stringify(one).length);
      });
    });
    return { played, results };
  }

  it('are used in the next run, in the order of the jobs', async () => {
    const other: Job = { ...job, player: 'beginner', level: 1 };
    const first = await ask([job, other]);
    expect(first.played).toBe(2);
    const second = await ask([other, job]);
    expect(second).toEqual({ played: 0, results: first.results.toReversed() });
  });

  it('are not used after a change to the rules, but again once it is undone', async () => {
    await ask([job]);
    writeFileSync(rules, 'two');
    expect((await ask([job])).played).toBe(1);
    writeFileSync(rules, 'one');
    expect((await ask([job])).played).toBe(0);
  });

  it('are not used for another seed, player, level or number', async () => {
    await ask([job]);
    const others: Job[] = [
      { ...job, seed: 2 },
      { ...job, player: 'experienced' },
      { ...job, level: 1 },
      { ...job, changes: [{ target: 'raptor', field: 'speed', value: 9 }] },
    ];
    expect((await ask(others)).played).toBe(others.length);
  });

  it('are found for numbers that are the same as before', async () => {
    await ask([job]);
    const { startingMoney } = levels[0];
    const same = [{ target: 'level', field: 'startingMoney', value: startingMoney }];
    expect((await ask([{ ...job, changes: same }])).played).toBe(0);
  });

  it('can be played again', async () => {
    await ask([job]);
    expect((await ask([job], true)).played).toBe(1);
  });

  it('survive a run that was stopped while writing', async () => {
    await ask([job]);
    const [name = ''] = readdirSync(join(folder, 'results'));
    writeFileSync(join(folder, 'results', name), '["cut o', { flag: 'a' });
    expect((await ask([job])).played).toBe(0);
  });

  it('of a plan stay when a tower changes that it does not buy', () => {
    const plain = describeJob({ ...planJob('spear throwers only', 'spear'), changes: [] });
    expect(describeJob(planJob('spear throwers only', 'catapult'))).toBe(plain);
    expect(describeJob(planJob('spear throwers only', 'spear'))).not.toBe(plain);
  });

  it('depend on all code that plays the games', () => {
    // Follows the imports, apart from the numbers in `data/`, which are part of each job.
    const found = new Set<string>();
    const follow = (file: string) => {
      if (found.has(file) || file.startsWith('src/data/')) return;
      found.add(file);
      for (const [, name = ''] of readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g))
        follow(`${posix.join(posix.dirname(file), name)}.ts`);
    };
    follow('scripts/balance/jobs.ts');
    expect(found.size).toBeGreaterThan(15);
    // The plan is serialized in full. Shared dino references from changes.ts are not.
    const inJobs = ['scripts/balance/plans.ts'];
    const missing = [...found].filter((file) => !ruleFiles().includes(file));
    expect(missing.sort()).toEqual(inJobs);
  });
});
