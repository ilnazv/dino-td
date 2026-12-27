import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const TURNS = 'scripts/turns/run.js';
const running = new Set<ChildProcess>();
afterEach(() => {
  for (const child of running) child.kill();
});

/** Sessions that share a turn of their own, apart from the one that these tests may run in. */
function start(port: number) {
  const folder = mkdtempSync(join(tmpdir(), 'turns-test-'));
  const log = join(folder, 'log');
  /** Lets a program end that waits. */
  const go = join(folder, 'go');
  const letGo = () => writeFileSync(go, '');
  writeFileSync(log, '');
  const script = join(folder, 'work.mjs');
  writeFileSync(
    script,
    `import { appendFileSync, existsSync } from 'node:fs';
    const [name, code, waits] = process.argv.slice(2);
    appendFileSync(${JSON.stringify(log)}, name + ' starts\\n');
    const looking = setInterval(() => {
      if (waits && !existsSync(${JSON.stringify(go)})) return;
      clearInterval(looking);
      appendFileSync(${JSON.stringify(log)}, name + ' ends\\n');
      process.exitCode = Number(code);
    }, 20);`,
  );
  const { CI: _, HAS_TURN: __, ...env } = process.env;
  const session = (args: readonly string[]) => {
    const child = spawn(process.execPath, [TURNS, ...args], {
      env: { ...env, TURNS_PORT: String(port) },
    });
    running.add(child);
    let output = '';
    child.stdout.on('data', (data) => {
      output += data;
    });
    const done = new Promise<number | null>((resolve) => child.on('close', resolve));
    return { child, done, says: () => output };
  };
  const work = (name: string, code = 0) => [script, name, String(code)];
  const longWork = (name: string) => [...work(name), 'waits'];
  const lines = () => readFileSync(log, 'utf8').split('\n').filter(Boolean);
  return { session, work, longWork, letGo, lines };
}

const TIMEOUT = 60_000;
const soon = { timeout: 20_000, interval: 50 };

describe('sessions that take turns', () => {
  it('run one after the other, in the order in which they came', { timeout: TIMEOUT }, async () => {
    const { session, work, longWork, letGo, lines } = start(47811);
    const a = session(longWork('a'));
    await expect.poll(lines, soon).toEqual(['a starts']);
    const b = session(work('b'));
    await expect.poll(b.says, soon).toContain('Waiting for other sessions to finish: work.mjs a');
    const c = session(work('c'));
    await expect.poll(c.says, soon).toContain('then work.mjs b');
    expect(lines()).toEqual(['a starts']);
    letGo();
    await Promise.all([a.done, b.done, c.done]);
    const inOrder = ['a starts', 'a ends', 'b starts', 'b ends', 'c starts', 'c ends'];
    expect(lines()).toEqual(inOrder);
  });

  it('pass on whether the program failed', { timeout: TIMEOUT }, async () => {
    const { session, work } = start(47812);
    expect(await session(work('a', 3)).done).toBe(3);
    expect(await session(work('b')).done).toBe(0);
  });

  it('do not wait for one that was killed', { timeout: TIMEOUT }, async () => {
    const { session, work, longWork, letGo, lines } = start(47813);
    const a = session(longWork('a'));
    await expect.poll(lines, soon).toEqual(['a starts']);
    a.child.kill('SIGKILL');
    expect(await session(work('b')).done).toBe(0);
    expect(lines()).toContain('b ends');
    // The program that lost its turn may still run.
    letGo();
  });

  it('let a program that has the turn start another one', { timeout: TIMEOUT }, async () => {
    const { session, work, lines } = start(47814);
    expect(await session([TURNS, ...work('a')]).done).toBe(0);
    expect(lines()).toEqual(['a starts', 'a ends']);
  });
});
