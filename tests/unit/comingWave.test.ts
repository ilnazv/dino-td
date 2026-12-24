import { describe, expect, it } from 'vitest';
import { compy, raptor, triceratops } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { comingWave } from '../../src/sim/comingWave';
import type { WaveDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const group = (enemy: typeof compy, count: number, start = 0) => ({
  enemy,
  count,
  start,
  interval: 0.1,
});
const worldWith = (...waves: WaveDef[]) => createWorld({ ...valleyLevel, waves }, 1);

describe('the coming wave', () => {
  it('adds up the groups of each kind, first to come first', () => {
    const world = worldWith([
      group(raptor, 3, 5),
      group(compy, 6),
      group(triceratops, 1, 7),
      group(compy, 4, 9),
    ]);
    expect(comingWave(world)).toEqual([
      { def: compy, count: 10 },
      { def: raptor, count: 3 },
      { def: triceratops, count: 1 },
    ]);
  });

  it('is the next one from the start of each wave, and nothing from the start of the last', () => {
    const world = worldWith([group(compy, 1)], [group(raptor, 2)]);
    const playWave = () => {
      while (world.status === 'wave') stepWorld(world);
    };
    applyCommand(world, { type: 'startWave' });
    expect(comingWave(world)).toEqual([{ def: raptor, count: 2 }]);
    playWave();
    expect(comingWave(world)).toEqual([{ def: raptor, count: 2 }]);
    applyCommand(world, { type: 'startWave' });
    expect(comingWave(world)).toBeNull();
    playWave();
    expect(world.status).toBe('won');
    expect(comingWave(world)).toBeNull();
  });
});
