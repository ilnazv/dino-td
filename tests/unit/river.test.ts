import { describe, expect, it } from 'vitest';
import { baryonyx, halszkaraptor, triceratops } from '../../src/data/enemies';
import { levels, valleyLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { laterLevels } from '../../src/data/worlds';
import { findTarget } from '../../src/sim/combat';
import { inWater, isFlooded } from '../../src/sim/flood';
import { formsOf } from '../../src/sim/forms';
import { tilesOf } from '../../src/sim/obstacles';
import { pathLength, pointAt } from '../../src/sim/path';
import { inRiver } from '../../src/sim/river';
import { placeOf, shortcutOf } from '../../src/sim/shortcut';
import { STEP_SECONDS } from '../../src/sim/time';
import type { EnemyDef, LevelDef, MapDef, TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  isFree,
  stepWorld,
  type World,
} from '../../src/sim/world';

/** A straight road, with a river across it that is wet from 9 to 11. */
const map: MapDef = {
  id: 'ford',
  width: 21,
  height: 7,
  path: [
    { x: 0, y: 3 },
    { x: 20, y: 3 },
  ],
  river: {
    line: [
      { x: 10, y: -5 },
      { x: 10, y: 12 },
    ],
    width: 2,
  },
};
const { river: _, ...dry } = map;

const upgrade = (from: TowerDef, id: string): TowerDef => {
  const found = formsOf(from).find((form) => form.id === id);
  if (!found) throw new Error(`No upgrade ${id}`);
  return found;
};
const tarPool = upgrade(tarSprayer, 'tarPool');
const witchDoctor = upgrade(tarSprayer, 'witchDoctor');
const poisonSpears = upgrade(spearThrower, 'poisonSpears');

/** Sends one dino down the road, past these towers. */
function start(
  builds: readonly (readonly [TowerDef, Vec2])[],
  on: MapDef = map,
  enemy: EnemyDef = triceratops,
): World {
  const level: LevelDef = {
    ...valleyLevel,
    map: on,
    approach: 0,
    startingMoney: 5000,
    towers: builds.length > 0 ? builds.map(([def]) => def) : [spearThrower],
    waves: [[{ enemy: { ...enemy, health: 5000 }, count: 1, start: 0, interval: 1 }]],
  };
  const world = createWorld(level, 1);
  for (const [def, tile] of builds)
    applyCommand(world, { type: 'buildTower', tower: def.id, tile });
  expect(world.towers).toHaveLength(builds.length);
  applyCommand(world, { type: 'startWave' });
  return world;
}

/** Calls this after each step with the dino, until it is through. */
function follow(world: World, look: (dino: World['enemies'][number], x: number) => void): void {
  while (world.status === 'wave') {
    stepWorld(world);
    const [dino] = world.enemies;
    if (dino) look(dino, pointAt(world.level.map.path, dino.distance).x);
  }
}
/** Not the first bit, as the water works from the step after the one in which a dino walks into it. */
const isWet = (x: number) => x > 9.1 && x < 11;
const nextToFord = { x: 12, y: 2 };

describe('a river', () => {
  it('keeps towers off the tiles whose middle is in the water', () => {
    const world = start([]);
    const free = (x: number) => canBuild(world, spearThrower.id, { x, y: 1 });
    expect([8, 9, 10, 11, 12].map(free)).toEqual([true, true, false, true, true]);
  });

  it('washes off tar that sticks, and nothing slows a dino in it', () => {
    let [before, wet, after] = [0, 0, 0];
    // Just before the ford and just behind it, so that both reach into the water.
    const world = start([
      [tarPool, { x: 8, y: 2 }],
      [tarSprayer, nextToFord],
    ]);
    follow(world, (dino, x) => {
      if (isWet(x)) {
        wet++;
        expect(dino.slowPercent).toBe(0);
        expect(dino.tar).toBeNull();
      } else if (x < 9 && dino.tar) before++;
      else if (x > 11 && dino.slowPercent > 0) after++;
    });
    for (const steps of [before, wet, after]) expect(steps).toBeGreaterThan(10);
  });

  it('washes off poison, which would go on harming on a dry road', () => {
    const play = (on: MapDef) => {
      const seen = { suffered: 0, poisonedBehind: false };
      follow(start([[poisonSpears, { x: 7, y: 2 }]], on), (dino, x) => {
        seen.suffered = dino.suffered;
        if (x > 13) seen.poisonedBehind ||= dino.poison !== null;
      });
      return seen;
    };
    const [wet, onDryRoad] = [play(map), play(dry)];
    expect(wet.poisonedBehind).toBe(false);
    expect(onDryRoad.poisonedBehind).toBe(true);
    expect(wet.suffered).toBeGreaterThan(0);
    expect(wet.suffered).toBeLessThan(onDryRoad.suffered);
  });

  it('washes off brew, and lets it work again behind the ford', () => {
    let [wet, after] = [0, 0];
    follow(start([[witchDoctor, nextToFord]]), (dino, x) => {
      if (isWet(x)) {
        wet++;
        expect(dino.brew).toBeNull();
      } else if (x > 11 && dino.brew) after++;
    });
    expect(wet).toBeGreaterThan(10);
    expect(after).toBeGreaterThan(10);
  });

  it('does not stop spears', () => {
    let [last, harm] = [0, 0];
    follow(start([[spearThrower, nextToFord]]), (dino, x) => {
      if (isWet(x)) harm += last - dino.health;
      last = dino.health;
    });
    expect(harm).toBeGreaterThan(0);
  });
});

describe('a Baryonyx', () => {
  const stoneNet = upgrade(catapult, 'stoneNet');
  const hornetNest = upgrade(catapult, 'hornetNest');
  const lava = upgrade(tarSprayer, 'boilingLava');
  // Whatever reaches the ford from its bank.
  const all = [spearThrower, catapult, stoneNet, hornetNest, lava].map(
    (def, i) => [def, { x: [12, 8, 12, 8, 12][i] ?? 0, y: [2, 2, 4, 4, 1][i] ?? 0 }] as const,
  );
  /** Health lost in the water, and on the road before and behind it. */
  const harmTo = (enemy: EnemyDef, on = map, builds = all) => {
    const harm = { wet: 0, dry: 0 };
    let last = 5000;
    follow(start(builds, on, enemy), (dino, x) => {
      harm[isWet(x) ? 'wet' : 'dry'] += last - dino.health;
      last = dino.health;
    });
    return harm;
  };

  it('is out of reach of everything while it dives, and not before or after', () => {
    const { wet, dry: around } = harmTo(baryonyx);
    expect(wet).toBe(0);
    expect(around).toBeGreaterThan(0);
  });

  it('is harmed in the water like any other if it could not dive, and on a map without a river', () => {
    expect(harmTo({ ...baryonyx, dives: false }).wet).toBeGreaterThan(0);
    expect(harmTo(baryonyx, dry).wet).toBeGreaterThan(0);
  });

  it('is not aimed at under water, so that towers shoot at others', () => {
    const world = start([[spearThrower, nextToFord]], map, baryonyx);
    let [aimed, wet] = [0, 0];
    follow(world, (_, x) => {
      const target = world.towers[0] && findTarget(world, world.towers[0]);
      if (x > 9 && x < 11) {
        wet++;
        expect(target).toBeNull();
      } else if (target) aimed++;
    });
    expect(wet).toBeGreaterThan(10);
    expect(aimed).toBeGreaterThan(10);
  });

  it('comes up clean of tar and poison', () => {
    let [before, behind] = [0, 0];
    const builds = [
      [tarPool, { x: 7, y: 2 }],
      [poisonSpears, { x: 7, y: 4 }],
    ] as const;
    follow(start(builds, map, baryonyx), ({ tar, poison }, x) => {
      if (x < 9 && tar && poison) before++;
      if (x > 9.1 && (tar || poison)) behind++;
    });
    expect(before).toBeGreaterThan(10);
    expect(behind).toBe(0);
  });
});

describe('the levels of the Great River', () => {
  it('hold dinos up clearly longer with tar behind the first ford than before it', () => {
    const map = riverLevels.find(({ id }) => id === 'first-ford')?.map;
    if (!map) throw new Error('There is no first ford');
    const stepsWith = (builds: Parameters<typeof start>[0]) => {
      let steps = 0;
      follow(start(builds, map), () => steps++);
      return steps;
    };
    const none = stepsWith([]);
    // As far from the water on both sides.
    const before = stepsWith([[tarPool, { x: 7, y: 6 }]]) - none;
    const behind = stepsWith([[tarPool, { x: 10, y: 6 }]]) - none;
    expect(before).toBeGreaterThan(0);
    expect(before).toBeLessThan(0.8 * behind);
  });

  it('let spears between the twin fords harm a Baryonyx clearly more than spears at a ford', () => {
    const map = riverLevels.find(({ id }) => id === 'twin-fords')?.map;
    if (!map) throw new Error('There are no twin fords');
    const harmFrom = (x: number, y: number) => {
      let left = 5000;
      follow(start([[spearThrower, { x, y }]], map, baryonyx), ({ health }) => {
        left = health;
      });
      return 5000 - left;
    };
    const between = harmFrom(6, 3);
    for (const [x, y] of [
      [1, 6],
      [13, 8],
      [16, 6],
    ] as const) {
      expect(harmFrom(x, y)).toBeGreaterThan(0);
      expect(harmFrom(x, y)).toBeLessThan(0.7 * between);
    }
  });

  it('have ids of their own, as the browser remembers wins by them', () => {
    const ids = [...levels, ...laterLevels].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  /** How many times the road goes through the water. */
  const fordsOf: Readonly<Record<string, number>> = {
    'last-of-the-jungle': 0,
    'reed-bank': 1,
    'first-ford': 1,
    'lily-pools': 1,
    'twin-fords': 2,
    'heron-bend': 1,
    'high-water': 1,
    'driftwood-island': 2,
    'the-rapids': 3,
    'sailjaws-deep': 2,
    'where-the-grass-dries': 1,
    'creek-bed': 1,
    'first-frost': 1,
    'red-steps': 0,
    'geyser-road': 0,
    'echo-canyon': 0,
    'the-long-ledge': 0,
    'bone-valley': 0,
    'thunder-mesa': 0,
    'painted-cliffs': 0,
    'snow-line': 0,
    'white-creek': 0,
    'warm-springs': 0,
    'the-ice-bridge': 1,
    'whistling-pines': 0,
    'lost-camp': 0,
    'avalanche-gap': 0,
    'blue-cave': 2,
    'grey-snow': 0,
    'winterclaws-peak': 0,
    'black-snow': 0,
    'burnt-pines': 0,
    'first-lava': 0,
    'basalt-steps': 0,
    'smoking-field': 0,
    'glass-road': 0,
    'two-eruptions': 0,
    'ember-night': 0,
    'craters-edge': 0,
    'throne-of-the-tyrant': 0,
    'the-way-down': 0,
    'last-embers': 0,
    'glow-moss': 3,
    'mushroom-hall': 0,
    'firefly-bridge': 1,
    'crystal-steps': 0,
    'the-quiet-road': 0,
    'roots-of-the-jungle': 0,
    'no-moon': 0,
    'nightwings-roost': 0,
  };

  it.each(laterLevels)(
    '$name has its fords inside the map, and no object in the water',
    (level) => {
      const { path, obstacles = [] } = level.map;
      const length = pathLength(path);
      const wet = (distance: number) => inRiver(level.map, pointAt(path, distance));
      let fords = 0;
      for (let distance = 0.1; distance <= length; distance += 0.1)
        if (wet(distance) && !wet(distance - 0.1)) fords++;
      expect(fords).toBe(fordsOf[level.id]);
      expect(wet(1)).toBe(false);
      expect(wet(length - 1)).toBe(false);
      for (const tile of obstacles.flatMap(tilesOf)) expect(inRiver(level.map, tile)).toBe(false);
    },
  );
});

describe('a Halszkaraptor', () => {
  const bend = riverLevels.find(({ id }) => id === 'heron-bend')?.map;
  if (!bend) throw new Error('There is no Heron Bend');
  /** Where one is at each step. */
  const wayOf = (enemy: EnemyDef, on: MapDef) => {
    const world = start([], on, enemy);
    const way: Vec2[] = [];
    follow(world, (dino) => way.push(placeOf(world, dino)));
    return way;
  };
  const onRoad = ({ x, y }: Vec2) =>
    bend.path.slice(1).some((to, i) => {
      const from = bend.path[i] ?? to;
      const [low, high] = [Math.min(from.x, to.x), Math.max(from.x, to.x)];
      const [top, bottom] = [Math.min(from.y, to.y), Math.max(from.y, to.y)];
      return x > low - 0.01 && x < high + 0.01 && y > top - 0.01 && y < bottom + 0.01;
    });

  it('leaves the road to swim along the river, and is back on it further on', () => {
    const away = wayOf(halszkaraptor, bend).map((spot) => !onRoad(spot));
    expect(away.indexOf(true)).toBeGreaterThan(0);
    expect(away.slice(away.indexOf(true), away.lastIndexOf(true)).every(Boolean)).toBe(true);
    expect(away.at(-1)).toBe(false);
    expect(wayOf({ ...halszkaraptor, swims: false }, bend).every(onRoad)).toBe(true);
  });

  it('moves as fast in the water as on the road, so it is through much sooner', () => {
    const way = wayOf(halszkaraptor, bend);
    const moves = way
      .slice(1)
      .map(({ x, y }, i) => Math.hypot(x - (way[i]?.x ?? x), y - (way[i]?.y ?? y)));
    // The step in which it comes back ashore may be a little longer.
    const long = moves.filter((move) => move > 1.05 * (moves[0] ?? 0));
    expect(long.length).toBeLessThanOrEqual(1);
    expect(way.length).toBeLessThan(0.8 * wayOf({ ...halszkaraptor, swims: false }, bend).length);
  });

  it('stays on the road of a river without a shortcut', () => {
    expect(wayOf(halszkaraptor, map).every(({ y }) => y === 3)).toBe(true);
  });

  it('is hit in the water, but not by a tower that only reaches the road it leaves out', () => {
    const harmFrom = (tile: Vec2) => {
      let left = 5000;
      follow(start([[spearThrower, tile]], bend, halszkaraptor), ({ health }) => {
        left = health;
      });
      return 5000 - left;
    };
    expect(harmFrom({ x: 7, y: 5 })).toBeGreaterThan(0);
    expect(harmFrom({ x: 7, y: 2 })).toBe(0);
  });

  it.each(riverLevels.filter(({ map }) => map.river?.shortcut))(
    'swims past no spot for a tower too closely in $name, and mostly in the water',
    (level) => {
      const { line, length } = shortcutOf(level.map, { swims: true }) ?? { line: [], length: 0 };
      const world = createWorld(level, 1);
      let wet = 0;
      let all = 0;
      for (let along = 0; along <= length; along += 0.1) {
        const spot = pointAt(line, along);
        all++;
        if (inRiver(level.map, spot)) wet++;
        for (let y = 0; y < level.map.height; y++)
          for (let x = 0; x < level.map.width; x++)
            if (Math.hypot(spot.x - x, spot.y - y) < 0.6)
              expect(isFree(world, { x, y })).toBe(false);
      }
      expect(wet / all).toBeGreaterThan(0.8);
    },
  );
});

describe('a river that rises', () => {
  /** Dry in the first wave, and two tiles beyond its banks in the second one. */
  const [dryTile, bankTile] = [
    { x: 2, y: 2 },
    { x: 12, y: 2 },
  ];
  const level: LevelDef = {
    ...valleyLevel,
    map: { ...map, river: { line: map.river?.line ?? [], width: 2, floods: 2 } },
    tides: [0, 1, 0],
    approach: 0,
    startingMoney: 5000,
    waves: Array.from({ length: 3 }, () => [
      { enemy: { ...triceratops, health: 5000 }, count: 1, start: 0, interval: 1 },
    ]),
  };
  /** Plays until the second wave has begun and the river stands still. */
  const flooded = (tower: TowerDef = spearThrower) => {
    const world = createWorld({ ...level, towers: [tower] }, 1);
    for (const tile of [dryTile, bankTile])
      applyCommand(world, { type: 'buildTower', tower: tower.id, tile });
    applyCommand(world, { type: 'startWave' });
    for (let i = 0; i < 200; i++) stepWorld(world);
    expect(world.flood).toBe(0);
    applyCommand(world, { type: 'startWave' });
    const heights: number[] = [];
    while (world.flood < 2) {
      stepWorld(world);
      heights.push(world.flood);
    }
    return { world, heights };
  };

  it('spreads slowly over its banks, and not over other ground', () => {
    const { world, heights } = flooded();
    expect(heights.length * STEP_SECONDS).toBeGreaterThan(4);
    expect(inWater(world, bankTile)).toBe(true);
    expect(inWater(world, dryTile)).toBe(false);
  });

  it('stops towers that stand in it, and lets no other be built there', () => {
    const { world } = flooded();
    const [dryOne, wetOne] = world.towers;
    if (!dryOne || !wetOne) throw new Error('Two towers were built');
    expect(isFlooded(world, dryOne)).toBe(false);
    expect(isFlooded(world, wetOne)).toBe(true);
    expect(canBuild(world, spearThrower.id, { x: 8, y: 4 })).toBe(false);
    for (const enemy of world.enemies) enemy.distance = bankTile.x;
    expect(findTarget(world, wetOne)).toBeNull();
    const shots = world.nextShotId;
    for (let i = 0; i < 60; i++) stepWorld(world);
    expect(world.nextShotId).toBe(shots);
  });

  it('keeps tar in it from slowing dinos', () => {
    const { world } = flooded(tarSprayer);
    const [, wetOne] = world.towers;
    for (const enemy of world.enemies) enemy.distance = 13.5;
    expect(wetOne && isFlooded(world, wetOne)).toBe(true);
    stepWorld(world);
    expect(world.enemies.map(({ slowPercent }) => slowPercent)).toEqual([0, 0]);
  });

  it('falls again before a calm wave and in it, and its towers go on', () => {
    const { world } = flooded();
    for (const enemy of world.enemies) enemy.distance = world.pathLength;
    stepWorld(world);
    const { flood } = world;
    while (world.status === 'ready') stepWorld(world);
    expect(world.flood).toBeLessThan(flood);
    for (let i = 0; i < 600; i++) stepWorld(world);
    expect(world.flood).toBe(0);
    const [, wetOne] = world.towers;
    expect(wetOne && isFlooded(world, wetOne)).toBe(false);
  });

  it('does not rise on a level without tides', () => {
    const world = start([], level.map);
    follow(world, () => expect(world.flood).toBe(0));
  });
});
