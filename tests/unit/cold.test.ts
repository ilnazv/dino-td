import { describe, expect, it } from 'vitest';
import { rankTiles } from '../../scripts/balance/tiles';
import { coldWith, fireAt, springAt } from '../../src/data/cold';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { coldTrial, ledgeTrial } from '../../src/data/trials';
import { coldAt, warmPlaces } from '../../src/sim/cold';
import { towerStats } from '../../src/sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld, stepWorld, type World } from '../../src/sim/world';

const upgrades: readonly TowerDef[] = tarSprayer.upgrades;
const lava = upgrades.find(
  ({ attack }) => attack.kind === 'slow' && attack.burns !== undefined,
) as TowerDef;

/** The trial level with this ground, and every tower for sale. */
function start(cold = coldWith(fireAt(3, 4), springAt(8, 8))): World {
  const level: LevelDef = {
    ...coldTrial,
    startingMoney: 10_000,
    towers: [spearThrower, catapult, tarSprayer, lava],
    map: { ...coldTrial.map, cold },
  };
  return createWorld(level, 1);
}

const build = (world: World, def: TowerDef, tile: Vec2) =>
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });

const shotsOn = (world: World, def: TowerDef, tile: Vec2) => {
  const { attack } = towerStats(world, { def, tile });
  return attack.kind === 'slow' ? null : attack.shotsPerSecond;
};

describe('cold ground', () => {
  it('makes a tower that throws a third slower, and changes nothing else of it', () => {
    const world = start();
    for (const def of [spearThrower, catapult]) {
      const stats = towerStats(world, { def, tile: { x: 11, y: 3 } });
      const { attack } = def;
      const slower = { ...attack, shotsPerSecond: attack.shotsPerSecond / 1.33 };
      expect(stats).toEqual({ cost: def.cost, range: def.range, attack: slower });
    }
  });

  it('leaves tar, brew and lava as they are', () => {
    const world = start();
    const slowing: readonly TowerDef[] = [tarSprayer, ...upgrades];
    for (const def of slowing)
      expect(towerStats(world, { def, tile: { x: 11, y: 3 } }).attack).toEqual(def.attack);
  });

  it('is warm on the 8 tiles around a fire or a spring, and no further', () => {
    const world = start();
    for (const middle of [
      { x: 3, y: 4 },
      { x: 8, y: 8 },
    ])
      for (let x = -2; x <= 2; x++)
        for (let y = -2; y <= 2; y++) {
          const isWarm = Math.max(Math.abs(x), Math.abs(y)) <= 1;
          const cold = coldAt(world, { x: middle.x + x, y: middle.y + y });
          expect(cold === null).toBe(isWarm);
        }
  });

  it('is no warmer between two fires', () => {
    const world = start(coldWith(fireAt(2, 4), fireAt(4, 4)));
    const { attack } = spearThrower;
    expect(shotsOn(world, spearThrower, { x: 3, y: 4 })).toBe(attack.shotsPerSecond);
  });

  it('is warm around a tower with lava for as long as it stands', () => {
    const world = start();
    const beside = { x: 11, y: 3 };
    build(world, lava, { x: 11, y: 4 });
    expect(world.towers).toHaveLength(1);
    expect(coldAt(world, beside)).toBeNull();
    expect(warmPlaces(world)).toHaveLength(3);
    applyCommand(world, { type: 'sellTower', id: world.towers[0]?.id ?? 0 });
    expect(coldAt(world, beside)).not.toBeNull();
  });

  it('has nothing built on a fire or a spring', () => {
    const world = start();
    for (const tile of [
      { x: 3, y: 4 },
      { x: 8, y: 8 },
    ])
      expect(canBuild(world, spearThrower.id, tile)).toBe(false);
    expect(canBuild(world, spearThrower.id, { x: 4, y: 4 })).toBe(true);
  });

  it('lets a tower throw fewer spears in a game', () => {
    const spearsFrom = (cold: ReturnType<typeof coldWith>) => {
      const world = start(cold);
      build(world, { ...spearThrower }, { x: 4, y: 4 });
      applyCommand(world, { type: 'startWave' });
      let spears = 0;
      for (let i = 0; i < 1200; i++)
        spears += stepWorld(world).filter(({ type }) => type === 'shotFired').length;
      return spears;
    };
    expect(spearsFrom(coldWith())).toBeLessThan(spearsFrom(coldWith(fireAt(3, 4))));
  });

  it('is only on maps that say so', () => {
    const world = createWorld(ledgeTrial, 1);
    expect(coldAt(world, { x: 1, y: 7 })).toBeNull();
    for (const def of towers)
      expect(towerStats(world, { def, tile: { x: 1, y: 7 } }).attack).toBe(def.attack);
  });
});

it('sends the simulated players to warm tiles, but only with towers that throw', () => {
  const scoreAt = (world: World, def: TowerDef) =>
    rankTiles(world, def).find(({ tile }) => tile.x === 4 && tile.y === 4)?.score ?? 0;
  const [warm, cold] = [start(), start(coldWith())];
  expect(scoreAt(warm, spearThrower)).toBeCloseTo(1.33 * scoreAt(cold, spearThrower));
  expect(scoreAt(warm, tarSprayer)).toBe(scoreAt(cold, tarSprayer));
});
