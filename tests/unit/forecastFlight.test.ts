import { describe, expect, it } from 'vitest';
import { forecast } from '../../scripts/balance/forecast';
import { place, rankTiles, sampleCrossing } from '../../scripts/balance/tiles';
import { nightwing } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { nightwingTrial, trialLevels } from '../../src/data/trials';
import { applyCommand, createWorld, isOver, stepWorld } from '../../src/sim/world';

const walk = { x: 2, y: 7 };
const flight = { x: 7, y: 7 };
const landed = { x: 13, y: 7 };
const skipped = { x: 7, y: 0 };
const wave = nightwingTrial.waves[0] ?? [];

describe('forecasting a flight between two walks', () => {
  it('counts the diagonal flight at its own length and leaves out the bend', () => {
    const trial = trialLevels.find(({ id }) => id === 'flight-trial');
    if (!trial) throw new Error('Missing flight trial');
    const crossing = sampleCrossing(trial.map);
    if (!crossing) throw new Error('Missing flight');
    const { points, lengths, inAir } = crossing;
    const length = (start: number, end?: number) =>
      lengths.slice(start, end).reduce((sum, gap) => sum + gap, 0);
    const takeoff = inAir.indexOf(true);
    const landing = inAir.lastIndexOf(true) + 1;
    // From (4, 2) to (7, 8), avoiding the road out to x = 11.
    expect(length(0, takeoff)).toBeCloseTo(4);
    expect(length(takeoff, landing)).toBeCloseTo(Math.hypot(3, 6));
    expect(length(landing)).toBeCloseTo(6);
    expect(points.every(({ x }) => x <= 7)).toBe(true);
    expect(inAir.slice(takeoff, landing).every(Boolean)).toBe(true);
  });

  it('keeps the usual road on a map without a flight', () => {
    expect(sampleCrossing(valleyLevel.map)).toBeNull();
  });

  it.each([
    [spearThrower, walk, true],
    [spearThrower, flight, true],
    [spearThrower, landed, true],
    [spearThrower, skipped, false],
    [catapult, walk, true],
    [catapult, flight, false],
    [catapult, landed, true],
    [catapult, skipped, false],
  ] as const)('compares %s at %o with shots in the dark', (def, tile, reaches) => {
    const world = createWorld(nightwingTrial, 1);
    const ranked = rankTiles(world, def).some(({ tile: at }) => at.x === tile.x && at.y === tile.y);
    const score = forecast(world, [{ def, tile }], wave);
    expect(place(world, { def, tile })).toBe(true);
    applyCommand(world, { type: 'startWave' });
    let shots = 0;
    while (!isOver(world)) {
      for (const event of stepWorld(world)) if (event.type === 'shotFired') shots++;
    }
    expect(shots > 0).toBe(reaches);
    expect(ranked).toBe(reaches);
    expect(score > 0).toBe(reaches);
    // Undo the forecast's logarithm to compare the estimated number of hits with actual shots.
    const damage = Math.expm1(score / nightwing.livesLost) * nightwing.health;
    const estimated = damage / (def.attack.damage - nightwing.armor);
    expect(Math.abs(estimated - shots)).toBeLessThan(1.1);
  });

  it('gives no credit to tar, brew or lava beneath the flight', () => {
    const world = createWorld(nightwingTrial, 1);
    const spear = { def: spearThrower, tile: flight };
    const plain = forecast(world, [spear], wave);
    for (const def of [tarSprayer, ...tarSprayer.upgrades]) {
      const under = { def, tile: { x: 7, y: 6 } };
      expect(forecast(world, [spear, under], wave)).toBe(plain);
    }
  });

  it('still values the loop for ordinary walkers and never reveals them with Nightwing', () => {
    const world = createWorld(nightwingTrial, 1);
    const plain = { ...nightwing, takesWing: undefined, wingbeat: undefined, shines: false };
    const ground = [{ enemy: plain, count: 1, interval: 1, start: 0 }];
    const atLoop = [{ def: spearThrower, tile: skipped }];
    expect(forecast(world, atLoop, ground)).toBeGreaterThan(0);
    const tower = [{ def: spearThrower, tile: walk }];
    // The trial has a crystal over the approach. Remove it to isolate Nightwing's own light.
    expect(forecast(world, tower, ground)).toBeGreaterThan(0);
    const dark = createWorld(
      { ...nightwingTrial, map: { ...nightwingTrial.map, dark: { lamp: 1, lights: [] } } },
      1,
    );
    expect(forecast(dark, tower, ground)).toBe(0);
    expect(forecast(dark, tower, [...wave, ...ground])).toBe(forecast(dark, tower, wave));
    const mixed = createWorld({ ...nightwingTrial, waves: [wave, ground] }, 1);
    expect(
      rankTiles(mixed, spearThrower).some(
        ({ tile }) => tile.x === skipped.x && tile.y === skipped.y,
      ),
    ).toBe(true);
  });
});
