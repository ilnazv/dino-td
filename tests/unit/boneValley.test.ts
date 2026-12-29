import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { oryctodromeus, pteranodon } from '../../src/data/enemies';
import { highlandLevels } from '../../src/data/highlands';
import { spearThrower } from '../../src/data/towers';
import { pathLength } from '../../src/sim/path';
import { placeOf, shortcutOf } from '../../src/sim/shortcut';
import type { TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = highlandLevels.find(({ id }) => id === 'bone-valley');
if (!level) throw new Error('Bone Valley is missing');
const valley = level;
const { map } = valley;
const line = shortcutOf(map, { flies: true });

/** Sends one Pteranodon, and returns what comes of it. */
function sendOne(tower?: TowerDef) {
  const waves = [[{ enemy: { ...pteranodon, health: 20 }, count: 1, start: 0, interval: 1 }]];
  const world = createWorld({ ...valley, waves, startingMoney: 1000 }, 1);
  const tile = map.ledges?.tiles[0] ?? { x: 0, y: 0 };
  if (tower) applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
  applyCommand(world, { type: 'startWave' });
  const over: number[] = [];
  let drops = 0;
  while (world.status === 'wave') {
    drops += stepWorld(world).filter(({ type }) => type === 'loadDropped').length;
    for (const enemy of world.enemies) {
      const isFlying = enemy.def.id === pteranodon.id;
      const { x, y } = placeOf(world, enemy);
      // Between the two sides of the bend.
      if (isFlying && x > 4 && x < 10) over.push(y);
    }
  }
  return { over, drops, lost: world.level.startingLives - world.lives };
}

describe('Bone Valley', () => {
  it('has a line that saves more than half of the way around the bend', () => {
    const { leaves = 0, returns = 0 } = line ?? {};
    const across = Math.hypot(
      (map.flight?.at(-1)?.x ?? 0) - (map.flight?.[0]?.x ?? 0),
      (map.flight?.at(-1)?.y ?? 0) - (map.flight?.[0]?.y ?? 0),
    );
    expect(across).toBeLessThan((returns - leaves) / 2);
    // There is enough road left to stop what they drop.
    expect(pathLength(map.path) - returns).toBeGreaterThan(8);
  });

  it('lets a Pteranodon fly over the bones and drop an Oryctodromeus behind them', () => {
    const { over, drops, lost } = sendOne();
    expect(over.length).toBeGreaterThan(0);
    expect(new Set(over)).toEqual(new Set([map.flight?.[0]?.y]));
    expect(drops).toBe(1);
    expect(lost).toBe(pteranodon.livesLost + oryctodromeus.livesLost);
  });

  it('has a ledge from which spears stop it before it drops anything', () => {
    expect(sendOne(spearThrower)).toMatchObject({ drops: 0, lost: 0 });
  });

  it('never brings too many dinos at once', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
