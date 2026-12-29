import { describe, expect, it } from 'vitest';
import { type Plan, play } from '../../scripts/balance/play';
import { pachyrhinosaurus } from '../../src/data/enemies';
import { passLevels } from '../../src/data/pass';
import { guardOf } from '../../src/sim/guard';
import type { EnemyDef, LevelDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'whistling-pines');
if (!level) throw new Error('Whistling Pines is missing');

/** Enough that no game ends early, so that the lives lost tell how well a plan does. */
const LIVES = 10_000;
const lost = (buy: readonly string[], on: LevelDef = level) => {
  const plan: Plan = { name: buy.join(), buy };
  const games = [1, 2, 3].map((seed) => play({ ...on, startingLives: LIVES }, plan, seed));
  return games.reduce((sum, { lives }) => sum + LIVES - lives, 0);
};

const huntersAlone = ['spear', 'huntingPair', 'spear', 'tar', 'huntingParty'];
const frogsAlone = ['spear', 'poisonSpears', 'spear', 'tar', 'frogRider'];
/** The same, with a Quake trebuchet for every second thrower. */
const withStones = (first: string, last: string) =>
  ['spear', first, 'catapult', 'bigBoulder', 'tar', last, 'quakeTrebuchet'] as const;

describe('Whistling Pines', { timeout: 180_000 }, () => {
  it('has the longest road of the first five levels', () => {
    const tilesOf = ({ map: { path } }: LevelDef) =>
      path.slice(1).reduce((sum, { x, y }, i) => {
        const from = path[i] ?? { x, y };
        return sum + Math.abs(x - from.x) + Math.abs(y - from.y);
      }, 0);
    const others = passLevels.slice(0, 4).map(tilesOf);
    expect(tilesOf(level)).toBeGreaterThan(Math.max(...others));
  });

  it('brings every Pachyrhinosaurus close enough to others to take the spears meant for them', () => {
    const wave = level.waves.at(-1) ?? [];
    const world = createWorld({ ...level, waves: [wave], startingLives: LIVES }, 1);
    applyCommand(world, { type: 'startWave' });
    const guards = new Set<number>();
    while (world.status === 'wave') {
      stepWorld(world);
      for (const enemy of world.enemies) {
        const guard = guardOf(world, enemy, () => true);
        if (guard) guards.add(guard.id);
      }
    }
    const count = wave.find(({ enemy }) => enemy === pachyrhinosaurus)?.count;
    expect(guards.size).toBe(count);
  });

  // Bone ballistas are left out: they go on through the shield, and win here without any stones.
  it.each([
    ['Spear throwers', ['spear'], ['spear', 'catapult']],
    ['Hunting parties', huntersAlone, withStones('huntingPair', 'huntingParty')],
    ['Frog riders', frogsAlone, withStones('poisonSpears', 'frogRider')],
  ])('is much harder for %s alone than for a mix with stones', (_, alone, mixed) => {
    expect(lost(alone)).toBeGreaterThan(1.5 * lost(mixed));
  });

  it('is hard for poison because of the shields', () => {
    const { guards: _, ...unarmed } = pachyrhinosaurus;
    const open = (enemy: EnemyDef) => (enemy === pachyrhinosaurus ? unarmed : enemy);
    const waves = level.waves.map((wave) =>
      wave.map((group) => ({ ...group, enemy: open(group.enemy) })),
    );
    expect(lost(frogsAlone)).toBeGreaterThan(3 * lost(frogsAlone, { ...level, waves }));
  });
});
