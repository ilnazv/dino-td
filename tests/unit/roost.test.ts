import { expect, it } from 'vitest';
import { upgradePlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { nightwing } from '../../src/data/enemies';
import { hollowLevels } from '../../src/data/hollow';
import { shortcutOf } from '../../src/sim/shortcut';

const roost = hollowLevels.at(-1);
if (roost?.id !== 'nightwings-roost') throw new Error('Missing Hollow finale');
const level = roost;

it('lets Nightwing fly between two campfires over a long loop', () => {
  expect(hollowLevels).toHaveLength(10);
  const flight = shortcutOf(level.map, nightwing);
  if (!flight) throw new Error('Missing flight');
  expect(flight.returns - flight.leaves).toBeGreaterThan(2 * flight.length);
  const fires = level.map.dark?.lights.filter(({ kind }) => kind === 'campfire') ?? [];
  expect(fires).toHaveLength(2);
  for (const { x, y } of flight.line)
    expect(fires.some(({ at, radius }) => Math.hypot(x - at.x, y - at.y) <= radius)).toBe(true);
});

it('can be won with harpoons without waking any mushrooms', () => {
  const plan = upgradePlans.find(({ name }) => name === 'all three, harpoons');
  if (!plan) throw new Error('Missing tower plan');
  const result = play(level, plan, 11);
  expect(result.won).toBe(true);
  expect(result.waves.at(-1)?.livesLost).toBe(0);
});
