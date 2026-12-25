import { describe, expect, it } from 'vitest';
import { spiralLevel, valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { isOnMap } from '../../src/sim/combat';
import { loadWorld, type SavedWorld, saveWorld } from '../../src/sim/save';
import type { LevelDef, TowerDef } from '../../src/sim/types';
import {
  applyCommand,
  type Command,
  createWorld,
  stepWorld,
  type World,
} from '../../src/sim/world';

// Rich enough to build every tower before the first wave.
const level: LevelDef = { ...valleyLevel, startingMoney: 1000 };

const build = (tower: TowerDef, x: number, y: number): Command => ({
  type: 'buildTower',
  tower: tower.id,
  tile: { x, y },
});

function newGame(): World {
  const world = createWorld(level, 3);
  for (const command of [
    build(tarSprayer, 3, 3),
    build(spearThrower, 5, 5),
    build(catapult, 8, 4),
  ]) {
    applyCommand(world, command);
  }
  expect(world.towers).toHaveLength(3);
  return world;
}

/** Starts the next wave if the game waits for it, then takes a step. */
function advance(world: World): void {
  if (world.status === 'ready') applyCommand(world, { type: 'startWave' });
  stepWorld(world);
}

/** Plays a new game until `moment` is true of it. */
function playUntil(moment: (world: World) => boolean): World {
  const world = newGame();
  for (let i = 0; i < 20_000; i++) {
    if (moment(world)) return world;
    advance(world);
  }
  throw new Error('The moment never came');
}

const throughJson = (world: World): World =>
  loadWorld(level, JSON.parse(JSON.stringify(saveWorld(world))) as SavedWorld);

/** What the player does after loading, by the number of steps since. */
const laterCommands: Record<number, Command> = {
  10: { type: 'togglePause' },
  20: { type: 'togglePause' },
  100: build(spearThrower, 3, 5),
  200: { type: 'sellTower', id: 2 },
  300: build(catapult, 10, 4),
  400: { type: 'upgradeTower', id: 3, to: 'stoneNet' },
  500: { type: 'sellTower', id: 3 },
};

const inFlight = (world: World, splashes: boolean) =>
  world.shots.some((shot) => (shot.splashRadius !== null) === splashes && shot.age < shot.duration);

const moments: readonly (readonly [string, (world: World) => boolean])[] = [
  [
    'with dinos off the map and more to come',
    (world) => world.spawns.length > 0 && world.enemies.some((enemy) => !isOnMap(enemy)),
  ],
  ['with a stone in the air', (world) => inFlight(world, true)],
  ['with a spear in the air', (world) => inFlight(world, false)],
  ['with slowed dinos', (world) => world.enemies.some((enemy) => enemy.slowPercent > 0)],
  [
    'with an upgraded tower and its stone in the air',
    (world) => {
      applyCommand(world, { type: 'upgradeTower', id: 3, to: 'bigBoulder' });
      return world.shots.some(({ def }) => def.id === 'bigBoulder');
    },
  ],
  ['between waves', (world) => world.status === 'ready' && world.wave === 2],
  [
    'with the crew halfway through an object, and another one cleared',
    (world) => {
      const [pond] = world.obstacles;
      const crewIsAt = world.crew?.obstacle;
      if (world.wave === 0 && !world.crew) applyCommand(world, { type: 'sendCrew', obstacle: 5 });
      else if (pond && !world.crew) applyCommand(world, { type: 'sendCrew', obstacle: pond.id });
      return crewIsAt === pond?.id && pond?.wavesLeft === 2 && world.status === 'wave';
    },
  ],
];

/** Plays both to the end with the same commands, comparing them after every step. */
function expectSameGame(original: World, copy: World): void {
  expect(copy).toEqual(original);
  for (let i = 0; i < 40_000; i++) {
    if (original.status === 'won' || original.status === 'lost') return;
    const command = laterCommands[i];
    for (const world of [original, copy]) {
      if (command) applyCommand(world, command);
      advance(world);
    }
    expect(copy).toEqual(original);
  }
  throw new Error('The game never ended');
}

describe('a saved game', () => {
  it.each(moments)('plays on like the original when saved %s', (_, moment) => {
    const original = playUntil(moment);
    expectSameGame(original, throughJson(original));
  });

  it('keeps the health of dinos that are tougher in some waves', () => {
    const waves = [spiralLevel.waves[0] ?? [], spiralLevel.waves[9] ?? []];
    const original = createWorld({ ...spiralLevel, waves }, 1);
    for (let i = 0; i < 20_000 && original.wave < 2; i++) advance(original);
    for (let i = 0; i < 300; i++) advance(original);
    const saved = JSON.parse(JSON.stringify(saveWorld(original))) as SavedWorld;
    const copy = loadWorld(original.level, saved);
    expect(original.enemies.length).toBeGreaterThan(0);
    expect(original.spawns.length).toBeGreaterThan(0);
    expect(copy).toEqual(original);
  });

  it('stays paused, and then plays on like the original', () => {
    const original = playUntil((world) => world.wave === 2 && world.enemies.length > 0);
    applyCommand(original, { type: 'togglePause' });
    const copy = throughJson(original);
    expect(copy.paused).toBe(true);
    for (const world of [original, copy]) {
      stepWorld(world);
      applyCommand(world, { type: 'togglePause' });
    }
    expectSameGame(original, copy);
  });

  it('shares nothing that changes with the original', () => {
    const original = playUntil((world) => world.spawns.length > 0 && inFlight(world, true));
    const before = structuredClone(original);
    const saved = saveWorld(original);
    const savedBefore = structuredClone(saved);
    // Without JSON, which would copy everything by itself.
    const copy = loadWorld(level, saved);

    applyCommand(copy, build(spearThrower, 3, 5));
    applyCommand(copy, { type: 'sendCrew', obstacle: 5 });
    for (let i = 0; i < 600; i++) advance(copy);

    expect(original).toEqual(before);
    expect(saved).toEqual(savedBefore);
  });

  it('cannot be loaded on another level', () => {
    const saved = saveWorld(newGame());
    expect(() => loadWorld({ ...level, id: 'canyon' }, saved)).toThrow(
      'The game was saved on level "valley", not "canyon"',
    );
  });

  it('cannot be loaded if the level lacks one of its towers or dinos', () => {
    const saved = saveWorld(playUntil((world) => world.enemies.length > 0));
    expect(() => loadWorld({ ...level, towers: [spearThrower, tarSprayer] }, saved)).toThrow(
      'The level has no tower "catapult"',
    );
    expect(() => loadWorld({ ...level, waves: [] }, saved)).toThrow(
      'The level has no dino "compy"',
    );
  });
});
