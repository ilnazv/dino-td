import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer, towers } from '../../src/data/towers';
import { ledgeTrial, trialLevels } from '../../src/data/trials';
import { laterLevels } from '../../src/data/worlds';
import { Effects } from '../../src/render/effects';
import { createLedges, groundHeight } from '../../src/render/ledges';
import { createTower } from '../../src/render/tower';
import { towerLook } from '../../src/render/towers';
import { findTarget } from '../../src/sim/combat';
import { formsOf } from '../../src/sim/forms';
import { ledgeAt } from '../../src/sim/ledges';
import { obstacleAt } from '../../src/sim/obstacles';
import { lengthOf, pathTiles, tileKey } from '../../src/sim/path';
import { inRiver } from '../../src/sim/river';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { placeOf } from '../../src/sim/shortcut';
import { towerStats } from '../../src/sim/stats';
import type { TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  salePrice,
  stepWorld,
  type World,
} from '../../src/sim/world';

const rock: Vec2 = { x: 7, y: 4 };
const ground: Vec2 = { x: 7, y: 3 };

function build(def: TowerDef, tile: Vec2, world: World = createWorld(ledgeTrial, 1)) {
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });
  const tower = world.towers.at(-1);
  if (!tower) throw new Error('It was not built');
  return { world, tower };
}

describe('a tower on a rock ledge', () => {
  it.each(towers.flatMap(formsOf))('reaches 30% further as $name', (def) => {
    const world = createWorld(ledgeTrial, 1);
    expect(towerStats(world, { def, tile: rock }).range).toBeCloseTo(def.range * 1.3);
    expect(towerStats(world, { def, tile: ground }).range).toBe(def.range);
  });

  it('costs 50% more to build', () => {
    const { world, tower } = build(catapult, rock);
    expect(tower.spent).toBe(catapult.cost * 1.5);
    expect(world.money).toBe(ledgeTrial.startingMoney - catapult.cost * 1.5);
    expect(build(catapult, ground).tower.spent).toBe(catapult.cost);
  });

  it('cannot be built with only the usual price', () => {
    const world = createWorld({ ...ledgeTrial, startingMoney: catapult.cost }, 1);
    expect(canBuild(world, catapult.id, ground)).toBe(true);
    expect(canBuild(world, catapult.id, rock)).toBe(false);
  });

  it('is upgraded for the usual price', () => {
    const { world, tower } = build(catapult, rock);
    const [upgrade] = catapult.upgrades ?? [];
    if (!upgrade) throw new Error('There is no upgrade');
    const { money } = world;
    applyCommand(world, { type: 'upgradeTower', id: tower.id, to: upgrade.id });
    expect(tower.def).toBe(upgrade);
    expect(money - world.money).toBe(upgrade.cost);
    expect(towerStats(world, tower).range).toBeCloseTo(upgrade.range * 1.3);
  });

  it('pays back a share of what was paid', () => {
    const { world, tower } = build(catapult, rock);
    expect(salePrice(world.level, tower)).toBe(tower.spent);
    tower.fullRefund = 0;
    const share = Math.floor((catapult.cost * 1.5 * ledgeTrial.refundPercent) / 100);
    expect(salePrice(world.level, tower)).toBe(share);
  });

  it('loses the same share to mud', () => {
    const { world, tower } = build(catapult, rock);
    tower.mud = { rangePercent: 50, stepsLeft: 10 };
    expect(towerStats(world, tower).range).toBeCloseTo(catapult.range * 0.65);
  });

  it('is saved as it is', () => {
    const { world } = build(catapult, rock);
    const [tower] = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world)))).towers;
    expect(tower).toEqual(world.towers[0]);
  });

  /** A dino on the road that is too far from the tower for its usual range. */
  function withDino(def: TowerDef) {
    const waves = [[{ enemy: { ...triceratops, speed: 0.001 }, count: 1, start: 0, interval: 1 }]];
    const { world, tower } = build(def, rock, createWorld({ ...ledgeTrial, waves }, 1));
    applyCommand(world, { type: 'startWave' });
    while (world.enemies.length === 0) stepWorld(world);
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('There is no dino');
    const away = () => {
      const { x, y } = placeOf(world, enemy);
      return lengthOf(x - rock.x, y - rock.y);
    };
    while (away() > def.range * 1.2) enemy.distance += 0.05;
    expect(away()).toBeGreaterThan(def.range);
    return { world, tower, enemy };
  }

  it('aims at dinos that it could not see from the ground', () => {
    const { world, tower } = withDino(spearThrower);
    expect(findTarget(world, tower)).not.toBeNull();
    expect(findTarget(world, { ...tower, tile: { ...ground, y: 4.0001 } })).toBeNull();
  });

  it('slows them with tar', () => {
    const { world, enemy } = withDino(tarSprayer);
    stepWorld(world);
    expect(enemy.slowPercent).toBeGreaterThan(0);
  });
});

describe('ledges on a map', () => {
  it.each([...levels, ...laterLevels, ...trialLevels])('are on free tiles in $name', ({ map }) => {
    const road = pathTiles(map.path);
    for (const tile of map.ledges?.tiles ?? []) {
      expect(tile.x >= 0 && tile.y >= 0 && tile.x < map.width && tile.y < map.height).toBe(true);
      expect(road.has(tileKey(tile))).toBe(false);
      expect(obstacleAt(map, tile)).toBeUndefined();
      expect(inRiver(map, tile)).toBe(false);
    }
  });
});

describe('the drawing of a ledge', () => {
  const height = groundHeight(ledgeTrial.map, rock);

  it('is a rock in the middle of each tile, as high as the ground on it', () => {
    const rocks = createLedges(ledgeTrial.map);
    expect(rocks.map(({ position: { x, z } }) => ({ x, y: z }))).toEqual(
      ledgeTrial.map.ledges?.tiles,
    );
    for (const { geometry } of rocks) {
      geometry.computeBoundingBox();
      expect(geometry.boundingBox?.max.y).toBeCloseTo(height);
    }
    expect(groundHeight(ledgeTrial.map, ground)).toBe(0);
    expect(ledgeAt(ledgeTrial.map, ground)).toBeUndefined();
  });

  it.each(towers.flatMap(formsOf).filter(({ attack }) => attack.kind !== 'slow'))(
    'lets the shots of the $name start higher, and land where they always do',
    ({ id }) => {
      const flights = [0, height].map((high) => {
        const effects = new Effects();
        towerLook(id).launch(effects, {
          thrower: 0,
          from: { x: 0, y: 0, height: high },
          to: { x: 2, y: 0 },
          duration: 0.5,
          splashRadius: 0.5,
          lineLength: 0,
          follow: () => null,
        });
        const flying = effects.model.children[0];
        if (!flying) throw new Error('Nothing flies');
        const start = flying.position.y;
        for (let i = 0; i < 49; i++) effects.update(0.01);
        return { start, end: flying.position.y };
      });
      const [low, high] = flights;
      expect((high?.start ?? 0) - (low?.start ?? 0)).toBeCloseTo(height);
      expect(Math.abs((high?.end ?? 0) - (low?.end ?? 0))).toBeLessThan(0.05);
    },
  );

  it('lets tar fall to the ground below', () => {
    const { model, update } = (() => {
      const tower = createTower(tarSprayer.id, { ...tarSprayer, height });
      return { model: tower.model, update: tower.update.bind(tower) };
    })();
    for (let i = 0; i < 120; i++) update(null, 1 / 60, true);
    model.updateMatrixWorld(true);
    let lowest = 0;
    model.traverse((part) => {
      if (!('instanceMatrix' in part)) return;
      const { array } = part.instanceMatrix as { array: ArrayLike<number> };
      for (let i = 0; i < array.length; i += 16) {
        if (!array[i]) continue;
        const spot = new Vector3(array[i + 12], array[i + 13], array[i + 14]);
        lowest = Math.min(lowest, spot.applyMatrix4(part.matrixWorld).y);
      }
    });
    expect(lowest).toBeLessThan(-height + 0.03);
    expect(lowest).toBeGreaterThanOrEqual(-height);
  });
});
