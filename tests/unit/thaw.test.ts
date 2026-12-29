import { describe, expect, it } from 'vitest';
import { rankTiles } from '../../scripts/balance/tiles';
import { coldWith, fireAt } from '../../src/data/cold';
import { ankylosaurus, cryolophosaurus, triceratops } from '../../src/data/enemies';
import { passLevels } from '../../src/data/pass';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { coldTrial } from '../../src/data/trials';
import { stopTower } from '../../src/sim/stopped';
import { toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { seconds } = cryolophosaurus.freezes;

function trial(warm: boolean, enemy: EnemyDef = triceratops, towers = coldTrial.towers) {
  const cold = coldWith(...(warm ? [fireAt(3, 4)] : []));
  const waves = [[{ enemy, count: 5, start: 0, interval: 1 }]];
  return createWorld({ ...coldTrial, towers, waves, map: { ...coldTrial.map, cold } }, 1);
}

/** Steps until a tower at (4, 4) is free that was just frozen or hit. */
function stopped(warm: boolean, by: 'ice' | 'blow'): number {
  const world = trial(warm);
  applyCommand(world, { type: 'buildTower', tower: 'spear', tile: { x: 4, y: 4 } });
  const [tower] = world.towers;
  if (!tower) throw new Error('There is no tower');
  stopTower(tower, by, seconds);
  applyCommand(world, { type: 'startWave' });
  let steps = 0;
  for (; tower.stopped; steps++) stepWorld(world);
  return steps;
}

describe('ice around a tower', () => {
  it('melts in half the time on warm ground', () => {
    expect(stopped(false, 'ice')).toBe(toSteps(seconds));
    expect(stopped(true, 'ice')).toBe(toSteps(seconds) / 2);
  });

  it('is the only thing that warmth helps against', () => {
    expect(stopped(true, 'blow')).toBe(stopped(false, 'blow'));
  });

  it('breaks when an Ankylosaurus hits it, and the next blow stops the tower', () => {
    const harmless = { ...spearThrower, attack: { ...spearThrower.attack, damage: 0 } } as TowerDef;
    const world = fight(harmless, { x: 3, y: 1 }, [3], ankylosaurus);
    const [tower] = world.towers;
    const [enemy] = world.enemies;
    if (!tower || !enemy) throw new Error('Something is missing');
    Object.assign(enemy, { speed: 0.001 });
    const untilHit = () => {
      for (let i = 0; i < toSteps(10); i++)
        if (stepWorld(world).some(({ type }) => type === 'towerClubbed')) return;
      throw new Error('It did not hit');
    };
    stopTower(tower, 'ice', 100);
    untilHit();
    expect(tower.stopped).toBeNull();
    untilHit();
    expect(tower.stopped?.by).toBe('blow');
  });
});

it('makes warm tiles worth more to the simulated players, also for tar, if dinos freeze towers', () => {
  const scoreOf = (warm: boolean, enemy: EnemyDef) =>
    rankTiles(trial(warm, enemy, [tarSprayer]), tarSprayer).find(
      ({ tile }) => tile.x === 4 && tile.y === 4,
    )?.score ?? 0;
  expect(scoreOf(true, triceratops)).toBe(scoreOf(false, triceratops));
  expect(scoreOf(true, cryolophosaurus)).toBeGreaterThan(scoreOf(false, cryolophosaurus));
});

describe('Avalanche Gap', () => {
  const level = passLevels.find(({ id }) => id === 'avalanche-gap');
  if (!level) throw new Error('Avalanche Gap is missing');

  it('has heaps of snow on its best tiles', () => {
    const { map } = level;
    const heaps = map.obstacles?.filter(({ def }) => def.id === 'snow-heap') ?? [];
    const bare = createWorld({ ...level, map: { ...map, obstacles: [] } }, 1);
    const best = rankTiles(bare, spearThrower).slice(0, 15);
    const under = heaps.filter(({ tile }) =>
      best.some((one) => one.tile.x === tile.x && one.tile.y === tile.y),
    );
    expect(under.length).toBeGreaterThanOrEqual(4);
  });

  it('brings Cryolophosaurus that freeze towers', () => {
    const waves = [level.waves.at(-1) ?? []];
    const world = createWorld({ ...level, waves, startingLives: 1000 }, 1);
    applyCommand(world, { type: 'buildTower', tower: 'spear', tile: { x: 4, y: 5 } });
    applyCommand(world, { type: 'startWave' });
    let frozen = 0;
    while (world.status === 'wave')
      frozen += stepWorld(world).filter(({ type }) => type === 'towerFrozen').length;
    expect(frozen).toBeGreaterThan(3);
  });
});
