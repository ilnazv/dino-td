import { Group, Mesh, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { thunderfoot } from '../../src/data/enemies';
import { levels, valleyLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { DinoModel } from '../../src/render/dino';
import { dinoLook } from '../../src/render/dinos';
import { besideDino, FALL_SECONDS, FallingSlab } from '../../src/render/fallingSlab';
import { slabsLeft } from '../../src/sim/slabs';
import { createWorld } from '../../src/sim/world';
import { strideOf } from '../../src/sound/footsteps';

const { slabs } = thunderfoot.sheds;

describe('the slabs on the back of Thunderfoot', () => {
  it('are as many as the rules say, and come off one by one', () => {
    const dino = new DinoModel(thunderfoot.id);
    expect(dino.keepPlates(slabs)).toHaveLength(0);
    for (let left = slabs - 1; left >= 0; left--) expect(dino.keepPlates(left)).toHaveLength(1);
    expect(dino.keepPlates(0)).toHaveLength(0);
  });

  it('are one fewer with each fifth of his health', () => {
    const world = createWorld(valleyLevel, 1);
    const left = (share: number) =>
      slabsLeft(world, { def: thunderfoot, health: thunderfoot.health * share });
    expect([1, 0.81, 0.8, 0.61, 0.4, 0.01, 0, -0.1].map(left)).toEqual([5, 5, 4, 4, 2, 1, 0, 0]);
  });

  it('fall to the ground, lie there for a moment and are gone', () => {
    const slab = new Group().add(new Mesh());
    slab.position.set(0, 2.5, 0);
    const to = besideDino(slab, new Quaternion(), 1);
    expect(to.y).toBeLessThan(0.2);
    const falling = new FallingSlab(slab, to);
    expect(falling.update(FALL_SECONDS)).toBe(true);
    expect(slab.position.distanceTo(to)).toBeLessThan(0.01);
    expect(slab.scale.length()).toBeCloseTo(new Vector3(1, 1, 1).length());
    expect(falling.update(5)).toBe(false);
  });
});

describe('Thunderfoot', () => {
  it('is heard whenever one of his four feet lands', () => {
    const { scale, walk } = dinoLook(thunderfoot.id);
    const cycle = (2 * walk.reach * scale) / walk.planted;
    expect(strideOf(thunderfoot.id)).toBeCloseTo(cycle / walk.lands.length, 3);
  });

  it('comes in no level yet', () => {
    const dinos = [...levels, ...riverLevels].flatMap(({ waves }) => waves.flat());
    expect(dinos.map(({ enemy }) => enemy.id)).not.toContain(thunderfoot.id);
  });
});
