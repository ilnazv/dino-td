import { valleyLevel } from '../../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../../src/data/towers';
import type { Vec2 } from '../../../src/sim/types';
import { applyCommand, createWorld, stepWorld, towerAt, type World } from '../../../src/sim/world';

// Plays a scripted game and writes down how it went. This is the only file that knows the game's
// API: when commands or the world change shape, change it here, and leave the recordings alone.

/** Without the objects that block building, and waves that start by themselves or pay for it, which came later than the recordings. */
const level = {
  ...valleyLevel,
  map: { ...valleyLevel.map, obstacles: [] },
  waveBreakSeconds: 1000,
  earlyStartBonus: 0,
  lateStartBonus: 0,
};

const towers = { spear: spearThrower, catapult, tar: tarSprayer };
type TowerName = keyof typeof towers;

/** What a player does before a given step. Towers are named by their tile, never by an id. */
export type Action = { readonly step: number } & (
  | { readonly do: 'build'; readonly tower: TowerName; readonly tile: Vec2 }
  | { readonly do: 'upgrade'; readonly to: string; readonly tile: Vec2 }
  | { readonly do: 'sell'; readonly tile: Vec2 }
  | { readonly do: 'pause' }
);

export const build = (step: number, tower: TowerName, x: number, y: number): Action => ({
  step,
  do: 'build',
  tower,
  tile: { x, y },
});
/** `to` is the id of an upgrade. */
export const upgrade = (step: number, to: string, x: number, y: number): Action => ({
  step,
  do: 'upgrade',
  to,
  tile: { x, y },
});
export const sell = (step: number, x: number, y: number): Action => ({
  step,
  do: 'sell',
  tile: { x, y },
});
/** Pauses, or carries on if already paused. */
export const pause = (step: number): Action => ({ step, do: 'pause' });

export interface Game {
  readonly name: string;
  readonly seed: number;
  /** Steps the player waits before starting each wave. */
  readonly waveGap: number;
  /** In the order they happen. */
  readonly actions: readonly Action[];
}

function perform(world: World, action: Action): void {
  switch (action.do) {
    case 'build':
      applyCommand(world, {
        type: 'buildTower',
        tower: towers[action.tower].id,
        tile: action.tile,
      });
      break;
    case 'upgrade': {
      const tower = towerAt(world, action.tile);
      if (tower) applyCommand(world, { type: 'upgradeTower', id: tower.id, to: action.to });
      break;
    }
    case 'sell': {
      const tower = towerAt(world, action.tile);
      if (tower) applyCommand(world, { type: 'sellTower', id: tower.id });
      break;
    }
    case 'pause':
      applyCommand(world, { type: 'togglePause' });
      break;
  }
}

function describeAction(action: Action): string {
  if (action.do === 'pause') return 'pause';
  const tile = `at ${action.tile.x},${action.tile.y}`;
  if (action.do === 'upgrade') return `upgrade to ${action.to} ${tile}`;
  return action.do === 'build' ? `build ${action.tower} ${tile}` : `sell ${tile}`;
}

/** Steps between fingerprints in a recording, so that a difference shows roughly when it began. */
const CHECKPOINT_STEPS = 600;
/** Ends a game that would otherwise never finish. */
const MOST_STEPS = 60_000;

/** Plays the whole game and returns its recording as text. */
export function record(game: Game): string {
  const world = createWorld(level, game.seed);
  const lines = [`seed ${game.seed}`];
  const actions = [...game.actions];
  let fingerprint = FNV_OFFSET;
  let readySteps = 0;
  let step = 0;

  while ((world.status === 'ready' || world.status === 'wave') && step < MOST_STEPS) {
    if (world.status === 'ready' && readySteps++ >= game.waveGap) {
      applyCommand(world, { type: 'startWave' });
      readySteps = 0;
    }
    while (actions[0] && actions[0].step <= step) {
      const action = actions[0];
      actions.shift();
      const before = `${world.money} ${world.paused}`;
      perform(world, action);
      const effect = before === `${world.money} ${world.paused}` ? 'ignored' : 'done';
      lines.push(`step ${step}: ${describeAction(action)}: ${effect}`);
    }

    const wasRunning = world.status === 'wave';
    stepWorld(world);
    step++;
    fingerprint = hash(fingerprint, observe(world));

    if (wasRunning && world.status !== 'wave') {
      lines.push(
        `step ${step}: wave ${world.wave} ended, lives ${world.lives}, money ${world.money}`,
      );
    }
    if (step % CHECKPOINT_STEPS === 0) lines.push(`step ${step}: fingerprint ${hex(fingerprint)}`);
  }

  lines.push(
    `result: ${world.status}, wave ${world.wave}, lives ${world.lives}, money ${world.money}`,
    `steps: ${step}`,
    `fingerprint: ${hex(fingerprint)}`,
  );
  return `${lines.join('\n')}\n`;
}

/** Everything a player could see change. Shots are left out, as they are only one way to attack. */
function observe(world: World): string {
  const enemies = world.enemies.map(({ distance, health, slowPercent }) =>
    [distance, health, slowPercent].map(round).join(' '),
  );
  return [world.status, world.wave, world.lives, world.money, enemies.length, ...enemies].join(';');
}

/** Hides floating point noise, which a harmless change to the order of sums can cause. */
const round = (value: number) => value.toFixed(9);

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** 32-bit FNV-1a, carrying on from an earlier hash. */
function hash(previous: number, text: string): number {
  let result = previous;
  for (let i = 0; i < text.length; i++) {
    result = Math.imul(result ^ text.charCodeAt(i), FNV_PRIME);
  }
  return result >>> 0;
}

const hex = (value: number) => value.toString(16).padStart(8, '0');
