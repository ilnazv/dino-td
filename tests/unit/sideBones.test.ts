import { expect, it } from 'vitest';
import { coelophysis, triceratops } from '../../src/data/enemies';
import { eruptionTrial } from '../../src/data/trials';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { placeOf, shortcutOf } from '../../src/sim/shortcut';
import { toSteps } from '../../src/sim/time';
import type { LevelDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const { bareAfterSeconds, eatsSeconds, lastSeconds } = coelophysis.scavenges;
const track = shortcutOf(eruptionTrial.map, { sideTrack: 0 });
if (!track) throw new Error('The trial has no side track');
const middle = (track.leaves + track.returns) / 2;

/** Lava fills the first bed from the start, and the bones of a Triceratops lie in the middle of the way around it. */
function start() {
  const level: LevelDef = {
    ...eruptionTrial,
    eruptions: [1, 9],
    waves: [
      [triceratops, coelophysis].map((enemy) => ({ enemy, count: 1, interval: 1, start: 0 })),
    ],
    startingLives: 100,
  };
  const world = createWorld(level, 1);
  applyCommand(world, { type: 'startWave' });
  while (world.enemies.length < 2) stepWorld(world);
  const [fallen, eater] = world.enemies;
  if (!fallen || !eater) throw new Error('One is missing');
  Object.assign(eater, { speed: 0.001, distance: 1, previousDistance: 1 });
  Object.assign(fallen, { distance: middle, previousDistance: middle, sideTrack: 0 });
  const where = placeOf(world, fallen);
  fallen.health = 0.001;
  fallen.poison = {
    poison: { harmPerSecond: 60, seconds: 1 },
    tower: { id: 1, def: level.towers[0] ?? eruptionTrial.towers[0] },
    stepsLeft: 60,
  } as typeof fallen.poison;
  stepWorld(world);
  return { world, eater, where };
}

const step = (world: World, steps: number) => {
  for (let i = 0; i < steps; i++) stepWorld(world);
};

it('bones of a dino that fell on a side track lie there, also in a loaded game', () => {
  const { world, where } = start();
  const saved = JSON.parse(JSON.stringify(saveWorld(world)));
  for (const { bones, level } of [world, loadWorld(world.level, saved)]) {
    const [left] = bones;
    if (!left) throw new Error('No bones');
    const at = placeOf(world, left);
    expect(level.map.path.every(({ y }) => y === 4)).toBe(true);
    expect(at.y).not.toBe(4);
    expect(Math.hypot(at.x - where.x, at.y - where.y)).toBeLessThan(0.1);
  }
});

it('they are eaten by a Coelophysis that comes along the side track', () => {
  const { world, eater } = start();
  Object.assign(eater, { speed: 1, distance: track.leaves - 0.1, previousDistance: 0 });
  step(world, 30);
  expect(eater.sideTrack).toBe(0);
  Object.assign(eater, { speed: 0.001, distance: middle });
  step(world, toSteps(bareAfterSeconds + eatsSeconds) + 5);
  expect(eater.meals).toBe(1);
  expect(world.bones).toHaveLength(0);
});

it('one that crosses the bed as far along the road does not reach them', () => {
  const { world, eater } = start();
  Object.assign(eater, { distance: middle, previousDistance: middle });
  step(world, toSteps(lastSeconds) - 5);
  expect(eater.sideTrack).toBeNull();
  expect(eater.meals).toBe(0);
  expect(world.bones).toHaveLength(1);
});
