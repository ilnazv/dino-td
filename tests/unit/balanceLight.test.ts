import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { place, rankTiles, seenAlong } from '../../scripts/balance/tiles';
import { darkTrial } from '../../src/data/hollow';
import { levels } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import type { LevelDef, LightDef, MapDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, isOver, stepWorld, type World } from '../../src/sim/world';

/** Without tar, which gives dinos away in the dark too. */
const BOUGHT = [spearThrower, catapult, spearThrower, catapult];

/** A crystal beside the bend that is this far along the road, where 1 is its end. */
function crystalAt({ path, width, height }: MapDef, share: number): LightDef {
  const bend = path[Math.round(share * path.length)] ?? { x: 0, y: 0 };
  const at = { x: Math.min(width - 1, bend.x + 1), y: Math.min(height - 1, bend.y + 1) };
  return { kind: 'crystal', at, radius: 2 };
}

/** Maps of the jungle in the dark, with light at two bends that are not always the best ones. */
const darkLevels = levels.slice(0, 6).map(({ map }): LevelDef => {
  const lights = [crystalAt(map, 1 / 4), crystalAt(map, 3 / 4)];
  const waves = darkTrial.waves.slice(0, 5);
  return { ...darkTrial, waves, map: { ...map, dark: { lamp: 1.6, lights } } };
});

/** The same world, for a player who does not notice that it is dark. */
function asIfLit(world: World): World {
  const { dark: _, ...map } = world.level.map;
  return { ...world, level: { ...world.level, map } };
}

/** The same towers, each on the tile that looks best to a player who knows the light or to one who does not. */
function build(level: LevelDef, knowsLight: boolean): World {
  const world = createWorld(level, 1);
  for (const def of BOUGHT) {
    const tile = rankTiles(knowsLight ? world : asIfLit(world), def)[0]?.tile;
    if (!tile || !place(world, { def, tile })) throw new Error(`No place for ${def.id}`);
  }
  return world;
}

/** The health that the towers take from all dinos of a level, however many get through. */
function harmDone(world: World): number {
  world.lives = Number.POSITIVE_INFINITY;
  const left = new Map<number, number>();
  let harm = 0;
  applyCommand(world, { type: 'startWave' });
  while (!isOver(world)) {
    for (const { id, health } of world.enemies) left.set(id, health);
    for (const event of stepWorld(world)) {
      if (event.type === 'dinoDefeated') harm += event.enemy.def.health;
      if (event.type === 'dinoEscaped')
        harm += event.enemy.def.health - (left.get(event.enemy.id) ?? 0);
    }
  }
  return harm;
}

describe('simulated players in the dark', () => {
  it('do clearly better with the same towers when they use the light', () => {
    const total = (knowsLight: boolean) =>
      darkLevels.reduce((sum, level) => sum + harmDone(build(level, knowsLight)), 0);
    expect(total(true)).toBeGreaterThan(total(false) * 1.2);
  });

  it('expect less of towers that see little of the road', () => {
    const wave = darkTrial.waves[0] ?? [];
    for (const level of darkLevels) {
      const world = build(level, false);
      const [dark, lit] = [world, asIfLit(world)].map((one) => forecast(one, one.towers, wave));
      expect(dark).toBeLessThan(lit ?? 0);
      expect(dark).toBeLessThanOrEqual(forecast(world, build(level, true).towers, wave));
    }
  });

  it('know that tar gives dinos away, and need no light where it is not dark', () => {
    const world = createWorld(darkTrial, 1);
    const tile = { x: 2, y: 6 };
    const lit = (def: TowerDef) => seenAlong(world, [{ def, tile }])?.filter(Boolean).length ?? 0;
    expect(lit(tarSprayer)).toBeGreaterThan(lit(spearThrower));
    expect(seenAlong(asIfLit(world), [], true)).toBeNull();
  });
});
