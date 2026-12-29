import { describe, expect, it } from 'vitest';
import { rankTiles, samplePath } from '../../scripts/balance/tiles';
import { baryonyx, compy, halszkaraptor, pteranodon } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { spearThrower } from '../../src/data/towers';
import { eruptionTrial, trialLevels } from '../../src/data/trials';
import { laterLevels } from '../../src/data/worlds';
import { dinosOf } from '../../src/sim/eggs';
import {
  bedAt,
  bedInWave,
  isOnOpenBed,
  isUnderLava,
  roadTiles,
  routeIn,
} from '../../src/sim/eruptions';
import { obstacleAt } from '../../src/sim/obstacles';
import { pathLength, pathTiles, tileKey } from '../../src/sim/path';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { placeOf, shortcutOf } from '../../src/sim/shortcut';
import { STEP_SECONDS } from '../../src/sim/time';
import type { EnemyDef, LevelDef } from '../../src/sim/types';
import {
  applyCommand,
  canBuild,
  createWorld,
  type Enemy,
  stepWorld,
  type World,
} from '../../src/sim/world';

/** One bed that erupts in wave 2, and waves of a single dino that comes at once. */
const levelOf = (enemy: EnemyDef = compy): LevelDef => {
  const { map } = eruptionTrial;
  return {
    ...eruptionTrial,
    map: { ...map, lavaBeds: map.lavaBeds?.slice(0, 1) },
    eruptions: [2],
    waves: Array.from({ length: 6 }, () => [{ enemy, count: 1, interval: 1, start: 0 }]),
    startingLives: 100,
  };
};
const track = shortcutOf(eruptionTrial.map, { sideTrack: 0 }) ?? {
  leaves: 0,
  returns: 0,
  length: 0,
};
const onBed = { x: 5, y: 2 };

const startWave = (world: World) => applyCommand(world, { type: 'startWave' });

function stepUntil(world: World, done: () => boolean): void {
  for (let step = 0; step < 20_000 && !done(); step++) stepWorld(world);
  expect(done()).toBe(true);
}

/** Starts this many waves and lets the dino of the last one walk to the village. Returns the tiles that it was on. */
function walk(world: World, waves: number): Set<string> {
  while (world.wave < waves) startWave(world);
  const seen = new Set<string>();
  const walker = (): Enemy | undefined => world.enemies.find(({ wave }) => wave === waves);
  stepUntil(world, () => walker() !== undefined);
  while (walker()) {
    const enemy = walker();
    if (!enemy) break;
    const { x, y } = placeOf(world, enemy);
    seen.add(tileKey({ x: Math.round(x), y: Math.round(y) }));
    stepWorld(world);
  }
  return seen;
}

describe('a lava bed', () => {
  it('glows a wave ahead, is full of lava for two waves, and is rock from then on', () => {
    const states = [0, 1, 2, 3, 4, 5].map((wave) =>
      bedInWave({ ...eruptionTrial, eruptions: [3] }, 0, wave),
    );
    expect(states).toEqual(['quiet', 'quiet', 'glows', 'lava', 'lava', 'rock']);
  });

  it.each([1, 4, 5])('lets dinos cross it in wave %i', (wave) => {
    const seen = walk(createWorld(levelOf(), 1), wave);
    expect(seen).toContain('4,4');
    expect(seen).toContain('5,4');
    expect(seen).not.toContain('4,7');
  });

  it.each([2, 3])('sends dinos around it in wave %i, when it is full of lava', (wave) => {
    const seen = walk(createWorld(levelOf(), 1), wave);
    expect(seen).not.toContain('4,4');
    for (const tile of ['2,6', '4,7', '7,6', '9,4']) expect(seen).toContain(tile);
  });

  it('erupts only once', () => {
    const level = levelOf();
    for (let wave = 4; wave < 50; wave++) expect(bedInWave(level, 0, wave)).toBe('rock');
  });
});

describe('a dino at the fork', () => {
  /** One in wave 1 that is this far along the road. */
  function dinoAt(distance: number, def?: EnemyDef) {
    const world = createWorld(levelOf(def), 1);
    startWave(world);
    stepUntil(world, () => (world.enemies[0]?.distance ?? -1) >= distance);
    const [enemy] = world.enemies;
    if (!enemy) throw new Error('No dino came');
    return { world, enemy };
  }

  it('goes on across the bed if it was past the fork before the lava came, and is not harmed', () => {
    const { world, enemy } = dinoAt(track.leaves + 0.5);
    startWave(world);
    expect(bedInWave(world.level, 0, world.wave)).toBe('lava');
    stepUntil(world, () => {
      expect(enemy.sideTrack).toBeNull();
      return enemy.distance > track.returns;
    });
    expect(enemy.health).toBe(compy.health);
  });

  it('keeps the lava off the road until it is across, but not off the rest of the bed', () => {
    const { world, enemy } = dinoAt(track.leaves + 0.5);
    startWave(world);
    expect(isUnderLava(world, onBed)).toBe(true);
    expect(isUnderLava(world, { x: 5, y: 4 })).toBe(false);
    stepUntil(world, () => enemy.distance >= track.returns);
    expect(isUnderLava(world, { x: 5, y: 4 })).toBe(true);
  });

  it('walks the side track to its end, also when the bed cools', () => {
    const { world, enemy } = dinoAt(0.5);
    startWave(world);
    stepUntil(world, () => enemy.sideTrack === 0);
    startWave(world);
    startWave(world);
    expect(bedInWave(world.level, 0, world.wave)).toBe('rock');
    stepUntil(world, () => {
      const isDone = enemy.distance >= track.returns;
      expect(enemy.sideTrack).toBe(isDone ? null : 0);
      return isDone;
    });
  });

  it('chooses again after it was thrown back to before the fork', () => {
    const { world, enemy } = dinoAt(track.leaves + 0.1);
    startWave(world);
    enemy.thrownBack = 0.6;
    stepUntil(world, () => enemy.distance < track.leaves);
    stepUntil(world, () => enemy.distance > track.leaves);
    expect(enemy.sideTrack).toBe(0);
  });

  it('walks as fast on the side track as on the road, which takes longer', () => {
    const { world, enemy } = dinoAt(0.5);
    startWave(world);
    stepUntil(world, () => enemy.sideTrack === 0);
    let before = placeOf(world, enemy);
    let walked = 0;
    let steps = 0;
    while (enemy.sideTrack === 0) {
      stepWorld(world);
      const at = placeOf(world, enemy);
      walked += Math.abs(at.x - before.x) + Math.abs(at.y - before.y);
      before = at;
      steps++;
    }
    expect(walked).toBeCloseTo(track.length, 0);
    expect(walked / steps).toBeCloseTo(enemy.speed * STEP_SECONDS, 2);
    expect(track.length).toBeGreaterThan(track.returns - track.leaves);
  });

  it('is still on the side track after saving and loading', () => {
    const { world, enemy } = dinoAt(0.5);
    startWave(world);
    stepUntil(world, () => enemy.sideTrack === 0);
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    const [copy] = loaded.enemies;
    expect(copy && placeOf(loaded, copy)).toEqual(placeOf(world, enemy));
  });
});

describe('one with a way of its own', () => {
  it('flies straight over the lava, which stays where it is', () => {
    const world = createWorld(levelOf(pteranodon), 1);
    startWave(world);
    startWave(world);
    stepUntil(world, () => (world.enemies.at(-1)?.distance ?? 0) > track.leaves + 1);
    const flyer = world.enemies.at(-1);
    expect(flyer?.sideTrack).toBeNull();
    expect(flyer && placeOf(world, flyer).y).toBe(4);
    expect(isUnderLava(world, { x: 5, y: 4 })).toBe(true);
    expect(flyer?.health).toBe(pteranodon.health);
  });

  it('keeps to its line through the air', () => {
    const level = levelOf(pteranodon);
    const flight = [
      { x: 1, y: 4 },
      { x: 9, y: 4 },
    ];
    const seen = walk(createWorld({ ...level, map: { ...level.map, flight } }, 1), 2);
    expect(seen).toContain('5,4');
    expect(seen).not.toContain('4,7');
  });

  it('walks around lava if it could swim, but there is no river', () => {
    expect(walk(createWorld(levelOf(halszkaraptor), 1), 2)).toContain('4,7');
    expect(walk(createWorld(levelOf(baryonyx), 1), 2)).toContain('4,7');
  });
});

describe('building', () => {
  const canStand = (world: World, tile = onBed) => canBuild(world, spearThrower.id, tile);

  it('is possible on a bed only once it is rock', () => {
    const world = createWorld(levelOf(), 1);
    const allowed = [canStand(world)];
    while (world.wave < 5) {
      startWave(world);
      allowed.push(canStand(world));
      expect(isOnOpenBed(world, onBed)).toBe(!allowed.at(-1));
    }
    expect(allowed).toEqual([false, false, false, false, true, true]);
  });

  it('is never possible on the side track or on the road across the bed', () => {
    const world = createWorld(levelOf(), 1);
    for (let wave = 0; wave < 6; wave++) {
      for (const tile of [
        { x: 4, y: 7 },
        { x: 2, y: 6 },
        { x: 5, y: 4 },
      ])
        expect(canStand(world, tile)).toBe(false);
      startWave(world);
    }
  });
});

describe('the simulated players', () => {
  it('look at the way that dinos take in the next wave', () => {
    const world = createWorld(levelOf(), 1);
    const tiles = () =>
      new Set(samplePath(world).map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`));
    expect(tiles()).toContain('4,4');
    startWave(world);
    expect(tiles()).not.toContain('4,4');
    expect(tiles()).toContain('4,7');
    startWave(world);
    startWave(world);
    expect(tiles()).toContain('4,4');
  });

  it('value the side track by how many waves still walk there', () => {
    const score = (world: World) =>
      rankTiles(world, spearThrower).find(({ tile }) => tile.x === 4 && tile.y === 8)?.score ?? 0;
    const world = createWorld(levelOf(), 1);
    const before = score(world);
    expect(before).toBeGreaterThan(0);
    startWave(world);
    expect(score(world)).toBeGreaterThan(before);
    for (let i = 0; i < 2; i++) startWave(world);
    expect(score(world)).toBe(0);
  });
});

const withBeds = [...levels, ...laterLevels, ...trialLevels].filter(({ map }) => map.lavaBeds);

describe.each(withBeds)('$name', (level) => {
  const { map, eruptions = [], waves } = level;
  const beds = map.lavaBeds ?? [];

  it('says when each bed erupts, late enough to see it coming, and all are cool in the last wave', () => {
    expect(eruptions).toHaveLength(beds.length);
    for (const [bed, wave] of eruptions.entries()) {
      expect(wave).toBeGreaterThan(1);
      expect(bedInWave(level, bed, waves.length)).toBe('rock');
    }
  });

  it('has side tracks that keep off the beds and other parts of the road, and nothing else there', () => {
    const road = pathTiles(map.path);
    const obstacles = map.obstacles ?? [];
    for (const { sideTrack, tiles } of beds) {
      const aside = [...pathTiles(sideTrack)];
      expect(aside.filter((key) => road.has(key))).toHaveLength(2);
      for (const key of aside) {
        const [x = 0, y = 0] = key.split(',').map(Number);
        expect(bedAt(map, { x, y })).toBeNull();
        expect(obstacleAt({ obstacles }, { x, y })).toBeUndefined();
      }
      expect(tiles.some((tile) => road.has(tileKey(tile)))).toBe(true);
      for (const tile of tiles) expect(obstacleAt({ obstacles }, tile)).toBeUndefined();
      expect(pathLength(sideTrack)).toBeGreaterThan(0);
    }
    expect(roadTiles(map).size).toBeGreaterThan(road.size);
  });

  it('has a way in every wave that crosses no lava', () => {
    for (let wave = 1; wave <= waves.length; wave++) {
      const way = pathTiles(routeIn(level, wave));
      const isLava = (bed: number) => bedInWave(level, bed, wave) === 'lava';
      for (const [bed, { tiles }] of beds.entries())
        expect(tiles.some((tile) => way.has(tileKey(tile)))).toBe(!isLava(bed));
    }
  });

  it('has no eggs, tunnels or flights, which do not know side tracks', () => {
    expect(dinosOf(level).filter(({ lays }) => lays)).toEqual([]);
    expect(map.softGround ?? map.flight).toBeUndefined();
  });
});

it('changes nothing on a map without beds', () => {
  const [level] = riverLevels;
  if (!level) throw new Error('There is no level');
  expect(routeIn(level, 3)).toBe(level.map.path);
  expect(roadTiles(level.map)).toEqual(pathTiles(level.map.path));
});
