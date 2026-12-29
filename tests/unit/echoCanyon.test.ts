import { describe, expect, it } from 'vitest';
import { ankylosaurus, oryctodromeus, pteranodon } from '../../src/data/enemies';
import { highlandLevels } from '../../src/data/highlands';
import { isBelow } from '../../src/sim/dig';
import type { EnemyDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const level = highlandLevels.find(({ id }) => id === 'echo-canyon');
if (!level) throw new Error('Echo Canyon is missing');
const canyon = level;

/** Sends some of a kind past an empty map, and returns what came of them. */
function send(enemy: EnemyDef, count: number, interval: number) {
  const waves = [[{ enemy, count, start: 0, interval }]];
  const world = createWorld({ ...canyon, waves, startingLives: 1000 }, 1);
  applyCommand(world, { type: 'startWave' });
  const [dug, thrown] = [new Set<string>(), new Set<string>()];
  let drops = 0;
  while (world.status === 'wave') {
    drops += stepWorld(world).filter(({ type }) => type === 'loadDropped').length;
    for (const one of world.enemies) {
      if (isBelow(world, one)) dug.add(one.def.id);
      if (one.thrownBack > 0) thrown.add(one.def.id);
    }
  }
  return { drops, dug: [...dug], thrown: [...thrown] };
}

describe('Echo Canyon', () => {
  it('brings all three new kinds in its last wave, over soft ground, a line for flyers and a geyser', () => {
    const kinds = canyon.waves.at(-1)?.map(({ enemy }) => enemy.id);
    for (const { id } of [ankylosaurus, oryctodromeus, pteranodon]) expect(kinds).toContain(id);
    const { softGround, flight, geysers } = canyon.map;
    expect([softGround?.length, geysers?.places.length]).toEqual([1, 1]);
    expect(flight).toBeDefined();
  });

  it('lets what a Pteranodon drops dig in, and the geyser throw it back after the tunnel', () => {
    const { drops, dug, thrown } = send(pteranodon, 12, 1);
    expect(drops).toBe(12);
    expect(dug).toEqual([oryctodromeus.id]);
    // Not those that still fly.
    expect(thrown).toEqual([oryctodromeus.id]);
  });
});
