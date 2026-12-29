import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { coverage, place, rankTiles, seenAlong } from '../../scripts/balance/tiles';
import { darkTrial } from '../../src/data/hollow';
import { levels } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import type { LevelDef, LightDef, MapDef, TowerDef } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  isOver,
  stepWorld,
  type World,
} from '../../src/sim/world';

/** A crystal beside the bend that is this far along the road, where 1 is its end. */
function crystalAt({ path, width, height }: MapDef, share: number): LightDef {
  const nearest = Math.round(share * path.length);
  const bend = path[Math.min(Math.max(nearest, 1), path.length - 2)] ?? { x: 0, y: 0 };
  const at = { x: Math.min(width - 1, bend.x + 1), y: Math.min(height - 1, bend.y + 1) };
  return { kind: 'crystal', at, radius: 2 };
}

/** Maps of the jungle in the dark, each with light in the middle of the road, at both ends, or in between. */
const darkLevels = levels.slice(0, 6).flatMap(({ map }) =>
  [[1 / 2], [0, 1], [1 / 4, 3 / 4]].map((shares): LevelDef => {
    const lights = shares.map((share) => crystalAt(map, share));
    const waves = darkTrial.waves.slice(0, 5);
    return {
      ...darkTrial,
      waves,
      map: { ...map, dark: { lamp: darkTrial.map.dark?.lamp ?? 0, lights } },
    };
  }),
);

/** The same world, for a player who does not notice that it is dark. */
function asIfLit(world: World): World {
  const { dark: _, ...map } = world.level.map;
  return { ...world, level: { ...world.level, map } };
}

/** The same towers, each on the tile that looks best to a player who knows the light or to one who does not. */
function build(level: LevelDef, towers: readonly TowerDef[], knowsLight: boolean): World {
  const world = createWorld(level, 1);
  for (const def of towers) {
    // Whoever does not know the light still cannot build on the tile of a crystal.
    const free = rankTiles(knowsLight ? world : asIfLit(world), def).filter(({ tile }) =>
      canBuild(world, def.id, tile),
    );
    const tile = free[0]?.tile;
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

/** How much more harm the same towers do on all these maps for a player who knows the light: 1 is just as much. */
function gainOf(towers: readonly TowerDef[]): number {
  const total = (knowsLight: boolean) =>
    darkLevels.reduce((sum, level) => sum + harmDone(build(level, towers, knowsLight)), 0);
  return total(true) / total(false);
}

describe('simulated players in the dark', () => {
  it('do better with their first two towers when they use the light', () => {
    expect(gainOf([spearThrower, catapult])).toBeGreaterThan(1.15);
  });

  it('do as well as others with more towers and tar, which light up enough by themselves', () => {
    const gain = gainOf([spearThrower, tarSprayer, spearThrower, catapult, spearThrower]);
    expect(gain).toBeGreaterThan(0.97);
  });

  it('expect less of a tower exactly where it does not see all of the road in its range', () => {
    const wave = darkTrial.waves[0] ?? [];
    const { range } = spearThrower;
    let hindered = 0;
    for (const level of darkLevels) {
      const world = createWorld(level, 1);
      const bright = asIfLit(world);
      for (const { tile } of rankTiles(world, spearThrower)) {
        const tower = { def: spearThrower, tile };
        const seen = seenAlong(world, [tower]);
        const seesAll = coverage(world, range, tile).every((isIn, i) => !isIn || seen?.[i]);
        const [dark, lit] = [forecast(world, [tower], wave), forecast(bright, [tower], wave)];
        if (seesAll) expect(dark).toBe(lit);
        else expect(dark).toBeLessThan(lit);
        if (!seesAll) hindered++;
      }
    }
    expect(hindered).toBeGreaterThan(0);
  });

  it('know that tar gives dinos away, and need no light where it is not dark', () => {
    const world = createWorld(darkTrial, 1);
    const tile = { x: 2, y: 6 };
    const lit = (def: TowerDef) => seenAlong(world, [{ def, tile }])?.filter(Boolean).length ?? 0;
    expect(lit(tarSprayer)).toBeGreaterThan(lit(spearThrower));
    expect(seenAlong(asIfLit(world), [], true)).toBeNull();
  });
});
