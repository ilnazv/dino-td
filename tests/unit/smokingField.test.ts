import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { smokingFieldLevel as level } from '../../src/data/ashlands';
import { kentrosaurus } from '../../src/data/enemies';
import { lengthOf, pathTiles } from '../../src/sim/path';
import type { Vec2 } from '../../src/sim/types';
import { applyCommand, canBuild, createWorld, stepWorld } from '../../src/sim/world';

const road = [...pathTiles(level.map.path)].map((key) => key.split(',').map(Number));
const fromRoad = ({ x, y }: Vec2) =>
  Math.min(...road.map(([rx = 0, ry = 0]) => lengthOf(rx - x, ry - y)));

/** Seconds for which a spear thrower on this tile is stopped while Kentrosaurus come and fall. */
function stoppedOn(tile: Vec2): { stopped: number; bursts: number; throws: number } {
  const waves = [[{ enemy: kentrosaurus, count: 12, start: 0, interval: 2 }]];
  const world = createWorld({ ...level, waves, startingMoney: 99_999, startingLives: 500 }, 1);
  const build = (tower: string, at: Vec2) =>
    applyCommand(world, { type: 'buildTower', tower, tile: at });
  build('spear', tile);
  // These bring them down in the first bend, close to both tiles.
  for (const at of [
    { x: 4, y: 3 },
    { x: 4, y: 4 },
    { x: 5, y: 3 },
    { x: 5, y: 4 },
    { x: 4, y: 5 },
  ])
    build('spear', at);
  expect(world.towers).toHaveLength(6);
  applyCommand(world, { type: 'startWave' });
  let [stopped, bursts, throws] = [0, 0, 0];
  const [tower] = world.towers;
  while (world.status === 'wave') {
    for (const event of stepWorld(world)) {
      if (event.type === 'dinoBurst') bursts++;
      if (event.type === 'shotFired' && event.shot.towerId === tower?.id) throws++;
    }
    if (tower?.stopped) stopped++;
  }
  return { stopped, bursts, throws };
}

describe('Smoking Field', () => {
  it('stops a tower next to the road, while one two tiles away keeps working', () => {
    const [near, far] = [
      { x: 2, y: 3 },
      { x: 1, y: 3 },
    ];
    expect([near, far].map(fromRoad)).toEqual([1, 2]);
    const [close, away] = [near, far].map(stoppedOn);
    expect(close?.bursts).toBeGreaterThan(5);
    expect(away?.bursts).toBeGreaterThan(5);
    expect(close?.stopped).toBeGreaterThan(0);
    expect(away?.stopped).toBe(0);
    expect(away?.throws).toBeGreaterThan(0);
  });

  it('has most places within reach of the road right beside it, and some further off that are safe', () => {
    const world = createWorld({ ...level, startingMoney: 99_999 }, 1);
    const places = Array.from({ length: level.map.width * level.map.height }, (_, i) => ({
      x: i % level.map.width,
      y: Math.floor(i / level.map.width),
    }))
      .filter((tile) => canBuild(world, 'spear', tile))
      .map(fromRoad);
    const beside = places.filter((far) => far <= kentrosaurus.bursts.radius);
    const safe = places.filter((far) => far > kentrosaurus.bursts.radius && far < 2.3);
    expect(beside.length).toBeGreaterThan(1.5 * safe.length);
    expect(safe.length).toBeGreaterThan(8);
  });

  it('brings Kentrosaurus in every wave, and never too many dinos at once', () => {
    for (const wave of level.waves)
      expect(wave.some(({ enemy }) => enemy.id === kentrosaurus.id)).toBe(true);
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
