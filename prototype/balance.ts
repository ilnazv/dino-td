import { mixedPlans, singleKindPlans } from '../scripts/balance/plans';
import { play } from '../scripts/balance/play';
import { valleyLevel } from '../src/data/levels';
import { pathLength, pointAt } from '../src/sim/path';
import { levels } from './layouts';
/** Plays Valley's waves on one layout, and lists tiles where separate lanes touch by accident. */
export function run(level: string, letter: string): string {
  const { map } = levels[level]!.options.find((o) => o.letter === letter)!;
  const steps = Array.from({ length: pathLength(map.path) + 1 }, (_, i) => pointAt(map.path, i));
  const crossings = steps.filter((p, i) => steps.some((q, j) => j > i && p.x === q.x && p.y === q.y));
  const touching = steps.flatMap((p, i) => steps.filter((q, j) => j > i + 1 && Math.hypot(p.x - q.x, p.y - q.y) === 1
    && !crossings.some((c) => (c.x === p.x && c.y === p.y) || (c.x === q.x && c.y === q.y))).map((q) => `${p.x},${p.y}-${q.x},${q.y}`));
  const lines = [...singleKindPlans, ...mixedPlans].map((plan) => {
    const games = [1, 2, 3, 4, 5].map((seed) => play({ ...valleyLevel, map }, plan, seed));
    return `  ${plan.name}: ${games.filter((g) => g.won).length}/5, lives ${games.reduce((n, g) => n + g.lives, 0) / 5}`;
  });
  return [`${letter}: ${crossings.length} crossings, touching: ${touching.join(' ') || 'none'}`, ...lines].join('\n');
}
