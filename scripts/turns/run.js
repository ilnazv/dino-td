// Runs a Node program when it is this session's turn, so that several sessions on one computer do not slow
// each other down: node scripts/turns/run.js <script> [arguments]
//
// Whoever listens on the port has the turn. The system frees a port when its program ends, however it ends,
// so a crash never blocks the others. Tickets, which are files, only decide who is next.
import { spawn, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const PORT = Number(process.env.TURNS_PORT ?? 47810);
const FOLDER = join(tmpdir(), `dino-td-turns-${PORT}`);
const LOOK_EVERY = 500;
/** A ticket that was not touched for this long is not in use, even if a new program has the same process id. */
const FORGOTTEN = 30_000;
const REMIND_EVERY = 60_000;

const command = process.argv.slice(2);
if (command.length === 0) {
  console.error('Say what to run: node scripts/turns/run.js <script> [arguments]');
  process.exit(1);
}

// On GitHub each job has its own computer. A program that has the turn may start others that ask for one.
const free = Boolean(process.env.CI) || process.env.HAS_TURN === 'yes';
const release = free ? () => {} : await takeTurn();

const child = spawn(process.execPath, command, {
  stdio: 'inherit',
  env: { ...process.env, HAS_TURN: 'yes' },
});
// Ctrl+C reaches the program too. The turn is kept until it has ended.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => child.kill());
child.on('error', (error) => {
  console.error(error.message);
  release();
  process.exit(1);
});
child.on('exit', (code) => {
  release();
  process.exit(code ?? 1);
});

/** Waits for the turn, and returns what gives it back. */
async function takeTurn() {
  mkdirSync(FOLDER, { recursive: true });
  const name = `${Date.now()}-${process.pid}`;
  const ticket = join(FOLDER, name);
  const branch = spawnSync('git', ['branch', '--show-current'], {
    encoding: 'utf8',
  }).stdout?.trim();
  const what = [basename(command[0]), ...command.slice(1)].join(' ');
  writeFileSync(ticket, `${what} (branch ${branch || 'unknown'})`);
  const leave = () => rmSync(ticket, { force: true });
  process.on('exit', leave);
  const touching = setInterval(() => touch(ticket), LOOK_EVERY);

  const started = Date.now();
  let reminded = Number.NEGATIVE_INFINITY;
  for (;;) {
    const ahead = waitingBefore(name);
    const server = ahead.length === 0 ? await listen() : null;
    if (server) {
      const seconds = Math.round((Date.now() - started) / 1000);
      if (Number.isFinite(reminded)) console.log(`It is your turn, after ${seconds} seconds.`);
      return () => {
        clearInterval(touching);
        leave();
        server.close();
      };
    }
    if (Date.now() - reminded > REMIND_EVERY) {
      reminded = Date.now();
      const others = ahead.length > 0 ? ahead.join(', then ') : `a program on port ${PORT}`;
      console.log(`Waiting for other sessions to finish: ${others}. This starts by itself.`);
    }
    await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY));
  }
}

/** What those with an earlier ticket run. The one that has the turn keeps its ticket until it is done. */
function waitingBefore(own) {
  return readdirSync(FOLDER)
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10) || a.localeCompare(b))
    .filter((name, _, names) => names.indexOf(name) < names.indexOf(own))
    .flatMap((name) => {
      const file = join(FOLDER, name);
      try {
        if (isRunning(name) && Date.now() - statSync(file).mtimeMs < FORGOTTEN)
          return [readFileSync(file, 'utf8')];
        rmSync(file, { force: true });
      } catch {
        // It was given back just now.
      }
      return [];
    });
}

/** Whether the program that took this ticket still runs. */
function isRunning(name) {
  try {
    process.kill(Number(name.split('-')[1]), 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function touch(file) {
  try {
    utimesSync(file, new Date(), new Date());
  } catch {
    // Another session took it for forgotten, such as after the computer slept. The port still keeps the turn.
  }
}

/** The server that holds the turn, or null while another program does. */
function listen() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', (error) => (error.code === 'EADDRINUSE' ? resolve(null) : reject(error)));
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}
