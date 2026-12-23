import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { DinoModel } from '../../src/render/dino';
import { clearHeight, EXIT_WALK, exitOf, playableArea } from '../../src/render/jungleLayout';
import { Raid } from '../../src/render/raid';
import { createVillage } from '../../src/render/village';
import type { MapDef } from '../../src/sim/types';

const downwards: MapDef = {
  id: 'downwards',
  width: 9,
  height: 6,
  path: [
    { x: 4, y: 0 },
    { x: 4, y: 5 },
  ],
};

describe('village', () => {
  it.each([valley, downwards])('stands outside the $id map and covers no playable tile', (map) => {
    const corners = createVillage(map).geometry.getAttribute('position');
    expect(corners.count).toBeGreaterThan(0);
    let hidden = 0;
    for (let i = 0; i < corners.count; i++) {
      const limit = clearHeight(playableArea(map), corners.getX(i), corners.getZ(i));
      if (corners.getY(i) > limit) hidden++;
    }
    expect(hidden).toBe(0);
  });
});

describe('a dino that got through', () => {
  it('walks straight on from the end of the path at its own speed, then is gone', () => {
    const raid = new Raid(new DinoModel('raptor'), 2, exitOf(valley), 20);
    expect(raid.model.position.toArray()).toEqual([13, 0, 3]);
    expect(raid.update(1)).toBe(true);
    expect(raid.model.position.toArray()).toEqual([15, 0, 3]);
    expect(raid.update(EXIT_WALK / 2)).toBe(false);
  });
});
