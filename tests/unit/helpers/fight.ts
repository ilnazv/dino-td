import { triceratops } from '../../../src/data/enemies';
import { valleyLevel } from '../../../src/data/levels';
import type { EnemyDef, TowerDef, Vec2 } from '../../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../../src/sim/world';

/** A path that comes straight at a tower on (7, 0) and turns away in front of it. */
const map = {
  id: 'corner',
  width: 12,
  height: 9,
  path: [
    { x: 0, y: 0 },
    { x: 6, y: 0 },
    { x: 6, y: 8 },
  ],
};

/** Very slow dinos at these distances along the path, and a tower. */
export function fight(
  def: TowerDef,
  tile: Vec2,
  distances: readonly number[],
  dino: EnemyDef = triceratops,
): World {
  const enemy = { ...dino, speed: 0.01 };
  const waves = [[{ enemy, count: distances.length, start: 0, interval: 1 / 60 }]];
  const level = {
    ...valleyLevel,
    map,
    approach: 0,
    waves,
    towers: [def],
    startingMoney: 1000,
    waveRewards: [],
  };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  while (world.enemies.length < distances.length) stepWorld(world);
  world.enemies.forEach((each, i) => {
    each.distance = distances[i] ?? 0;
  });
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });
  return world;
}
