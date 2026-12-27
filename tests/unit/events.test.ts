import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import type { GameEvent } from '../../src/sim/events';
import type { EnemyDef, LevelDef, TowerDef, Vec2 } from '../../src/sim/types';
import {
  applyCommand,
  type Command,
  createWorld,
  earlyStartBonus,
  stepWorld,
  type World,
} from '../../src/sim/world';

const still: EnemyDef = { ...triceratops, speed: 0, armor: 0 };
const SPEAR_STEPS = 9;
const STONE_STEPS = 30;

/** A long straight path along the top row, with one wave of these dinos all at once. */
function level(enemies: readonly EnemyDef[], waves = 1): LevelDef {
  const wave = enemies.map((enemy) => ({ enemy, count: 1, start: 0, interval: 0 }));
  return {
    ...valleyLevel,
    approach: 0,
    map: {
      id: 'straight',
      width: 21,
      height: 5,
      path: [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
      ],
    },
    waves: Array.from({ length: waves }, () => wave),
    startingMoney: 1000,
    waveRewards: [20, 30],
  };
}

const build = (tower: TowerDef, tile: Vec2): Command => ({
  type: 'buildTower',
  tower: tower.id,
  tile,
});

/** A world with these towers along the second row, one tile apart, and its first wave started. */
function start(definition: LevelDef, ...towers: TowerDef[]): World {
  const world = createWorld(definition, 1);
  towers.forEach((tower, x) => {
    applyCommand(world, build(tower, { x, y: 1 }));
  });
  applyCommand(world, { type: 'startWave' });
  return world;
}

function step(world: World, steps: number): GameEvent[] {
  return Array.from({ length: steps }, () => stepWorld(world)).flat();
}

function ofType<Type extends GameEvent['type']>(events: readonly GameEvent[], type: Type) {
  return events.filter((event): event is Extract<GameEvent, { type: Type }> => event.type === type);
}

const types = (events: readonly GameEvent[]) => events.map(({ type }) => type);
const spearSource = { id: 1, def: spearThrower };

describe('events', () => {
  it('report towers built, upgraded and sold, but not requests that were ignored', () => {
    const world = createWorld(level([still]), 1);
    const tile = { x: 0, y: 1 };
    const [bigBoulder] = catapult.upgrades ?? [];
    if (!bigBoulder) throw new Error('The catapult has no upgrades');
    const upgrade: Command = { type: 'upgradeTower', id: 1, to: bigBoulder.id };
    const sell: Command = { type: 'sellTower', id: 1 };
    const apply = (command: Command) => applyCommand(world, command);

    expect(apply(build(catapult, tile))).toEqual([
      { type: 'towerBuilt', tower: { id: 1, def: catapult } },
    ]);
    expect(apply(build(catapult, tile))).toEqual([]);
    const tower = { id: 1, def: bigBoulder };
    expect(apply(upgrade)).toEqual([{ type: 'towerUpgraded', tower }]);
    expect(apply(upgrade)).toEqual([]);
    expect(apply(sell)).toEqual([{ type: 'towerSold', tower }]);
    expect(apply(sell)).toEqual([]);
  });

  it('report a spear fired, and later its landing and then its hit', () => {
    const world = start(level([still]), spearThrower);
    const enemy = { id: 1, def: still };

    const fired = stepWorld(world);
    const shot = { ...world.shots[0] };
    expect(shot).toMatchObject({ towerId: 1, def: spearThrower, targetId: 1, age: 0 });
    expect(fired).toEqual([{ type: 'shotFired', shot }]);

    expect(step(world, (shot.duration ?? 0) - 1)).toEqual([]);
    expect(stepWorld(world)).toEqual([
      { type: 'shotLanded', shot: { ...shot, age: shot.duration } },
      { type: 'dinoHit', enemy, tower: spearSource, harm: 11 },
    ]);
  });

  it('report a hit that armor absorbs as losing no health', () => {
    const world = start(level([{ ...still, armor: 99 }]), spearThrower);
    expect(ofType(step(world, 1 + SPEAR_STEPS), 'dinoHit')).toMatchObject([{ harm: 0 }]);
  });

  it('report a stone landing before the hits of its splash, on every dino near it', () => {
    const world = start(level([still, still, still]), catapult);
    expect(types(stepWorld(world))).toEqual(['shotFired']);
    expect(step(world, STONE_STEPS - 1)).toEqual([]);
    const landing = stepWorld(world);
    expect(types(landing)).toEqual(['shotLanded', 'dinoHit', 'dinoHit', 'dinoHit']);
    expect(ofType(landing, 'dinoHit').map(({ enemy, harm }) => [enemy.id, harm])).toEqual([
      [1, 25],
      [2, 25],
      [3, 25],
    ]);
  });

  it('name the catapult that threw a stone, though it has been sold', () => {
    const world = start(level([still]), catapult);
    stepWorld(world);
    applyCommand(world, { type: 'sellTower', id: 1 });
    const events = step(world, STONE_STEPS);
    expect(ofType(events, 'dinoHit')).toMatchObject([{ tower: { id: 1, def: catapult } }]);
  });

  it('report a dino defeated once, by the hit that took its last health', () => {
    const weak = { ...compy, speed: 0, health: 15 };
    const world = start(level([weak]), spearThrower, spearThrower, spearThrower);
    const events = step(world, 1 + SPEAR_STEPS);
    const enemy = { id: 1, def: weak };

    // It has 4 health left for the second spear, and none for the third, which is not thrown.
    expect(ofType(events, 'dinoHit').map(({ harm }) => harm)).toEqual([11, 4]);
    expect(events.slice(-2)).toEqual([
      { type: 'dinoDefeated', enemy, tower: { id: 2, def: spearThrower }, reward: compy.reward },
      { type: 'waveEnded', wave: 1, reward: 20 },
    ]);
    expect(ofType(events, 'dinoDefeated')).toHaveLength(1);
  });

  it('do not hit a dino again that a stone landing in the same step has defeated', () => {
    const world = start(level([{ ...compy, speed: 0 }]), catapult, catapult);
    const money = world.money;
    const events = step(world, 1 + STONE_STEPS);
    expect(ofType(events, 'shotLanded')).toHaveLength(2);
    expect(ofType(events, 'dinoHit')).toMatchObject([{ harm: compy.health }]);
    expect(ofType(events, 'dinoDefeated')).toMatchObject([{ tower: { id: 1 } }]);
    expect(world.money).toBe(money + compy.reward + 20);
  });

  it('report a dino that escapes, with no more lives than were left to lose', () => {
    const runner = { ...triceratops, speed: 100 };
    const world = start({ ...level([runner, runner]), startingLives: 4 });
    const events = step(world, 60);
    expect(ofType(events, 'dinoEscaped').map(({ livesLost }) => livesLost)).toEqual([3, 1]);
    expect(events.at(-1)).toEqual({ type: 'waveEnded', wave: 1, reward: 0 });
    expect(world.status).toBe('lost');
  });

  it('report each wave that starts and ends, and nothing for ignored commands', () => {
    const world = createWorld(level([{ ...raptor, speed: 100 }], 2), 1);
    for (const wave of [1, 2]) {
      const bonus = earlyStartBonus(world);
      expect(applyCommand(world, { type: 'startWave' })).toEqual([
        { type: 'waveStarted', wave, bonus },
      ]);
      expect(applyCommand(world, { type: 'sellTower', id: 99 })).toEqual([]);
      expect(ofType(step(world, 60), 'waveEnded')).toEqual([
        { type: 'waveEnded', wave, reward: wave === 1 ? 20 : 30 },
      ]);
    }
    expect(world.status).toBe('won');
    expect(applyCommand(world, { type: 'startWave' })).toEqual([]);
    expect(stepWorld(world)).toEqual([]);
  });

  it('report one end for waves that end together', () => {
    const world = createWorld(level([{ ...raptor, speed: 100 }], 2), 1);
    for (const bonus of [0, valleyLevel.earlyStartBonus])
      expect(applyCommand(world, { type: 'startWave' })).toMatchObject([
        { type: 'waveStarted', bonus },
      ]);
    step(world, 2);
    for (const enemy of world.enemies) enemy.distance = world.pathLength;
    expect(ofType(step(world, 60), 'waveEnded')).toEqual([
      { type: 'waveEnded', wave: 2, reward: 50 },
    ]);
    expect(world.status).toBe('won');
  });

  it('add up to what happened to the world over a whole game', () => {
    // Without objects, these towers win. Only a runner in the first wave gets through.
    const map = { ...valleyLevel.map, obstacles: [] };
    const startingMoney = 260;
    const runner = { enemy: { ...raptor, speed: 60 }, count: 1, start: 0, interval: 1 };
    const [first = [], ...later] = valleyLevel.waves;
    const withRunner = [[runner, ...first], ...later];
    const world = createWorld({ ...valleyLevel, map, startingMoney, waves: withRunner }, 1);
    const events: GameEvent[] = [];
    // The latest health of every dino that has been in the world.
    const health = new Map<number, number>();
    const plan = [
      build(spearThrower, { x: 3, y: 4 }),
      build(catapult, { x: 6, y: 4 }),
      build(tarSprayer, { x: 3, y: 3 }),
      build(spearThrower, { x: 5, y: 4 }),
      build(catapult, { x: 7, y: 4 }),
      build(catapult, { x: 6, y: 5 }),
      build(spearThrower, { x: 8, y: 4 }),
      build(catapult, { x: 7, y: 5 }),
      build(spearThrower, { x: 8, y: 5 }),
      build(catapult, { x: 5, y: 5 }),
      build(catapult, { x: 6, y: 3 }),
      build(tarSprayer, { x: 10, y: 4 }),
      build(spearThrower, { x: 10, y: 5 }),
      build(catapult, { x: 8, y: 7 }),
    ];
    let spent = 0;

    while (world.status === 'ready' || world.status === 'wave') {
      if (world.status === 'ready') {
        events.push(...applyCommand(world, { type: 'startWave' }));
      }
      const [next] = plan;
      if (next) {
        const before = world.money;
        applyCommand(world, next);
        if (world.money < before) plan.shift();
        spent += before - world.money;
      }
      events.push(...stepWorld(world));
      for (const enemy of world.enemies) health.set(enemy.id, enemy.health);
    }

    expect(world.status).toBe('won');
    const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
    const defeated = ofType(events, 'dinoDefeated');
    const escaped = ofType(events, 'dinoEscaped');
    const hits = ofType(events, 'dinoHit');
    expect(defeated.length).toBeGreaterThan(0);
    expect(escaped.length).toBeGreaterThan(0);

    // Every dino left in one way, once.
    const gone = [...defeated, ...escaped].map(({ enemy }) => enemy.id);
    expect(new Set(gone).size).toBe(gone.length);
    expect(gone).toHaveLength(world.nextEnemyId - 1);
    for (const { enemy } of defeated) health.set(enemy.id, 0);
    for (const { enemy } of [...defeated, ...escaped]) {
      const lost = sum(hits.filter((hit) => hit.enemy.id === enemy.id).map(({ harm }) => harm));
      expect(lost).toBe(enemy.def.health - (health.get(enemy.id) ?? Number.NaN));
    }

    const paid = [...defeated, ...ofType(events, 'waveEnded')];
    const bonuses = sum(ofType(events, 'waveStarted').map(({ bonus }) => bonus));
    const earned = bonuses + sum(paid.map(({ reward }) => reward));
    expect(world.money).toBe(startingMoney - spent + earned);
    expect(world.lives).toBe(
      valleyLevel.startingLives - sum(escaped.map(({ livesLost }) => livesLost)),
    );
    expect(ofType(events, 'shotFired')).toHaveLength(world.nextShotId - 1);
    const waves = Array.from({ length: world.wave }, (_, i) => i + 1);
    expect(ofType(events, 'waveStarted').map(({ wave }) => wave)).toEqual(waves);
    expect(ofType(events, 'waveEnded').map(({ wave }) => wave)).toEqual(waves);
  });
});
