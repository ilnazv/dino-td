import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { enemies, raptor, tyrantKing } from '../../src/data/enemies';
import { valleyLevel } from '../../src/data/levels';
import { breakCrust } from '../../src/render/crust';
import { DinoModel } from '../../src/render/dino';
import { dinoLooks } from '../../src/render/dinos';
import type { Build, Joint, Leg } from '../../src/render/dinos/look';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import type { EnemyDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

/** Everything about a build but how it looks. */
function jointsOf({ neck, head, jaw, tail, arms = [], legs, middle, headScale }: Build) {
  const joints = [neck, head, jaw, ...tail, ...arms].map(({ pivot }: Joint) => pivot);
  return { joints, middle, headScale, legs: legs.map(({ shapes, ...leg }: Leg) => leg) };
}

const covered = enemies.flatMap(({ id }) =>
  dinoLooks(id).flatMap(({ name, build, under }) => (under ? [{ id, name, build, under }] : [])),
);

describe('a crust', () => {
  it.each(covered)('of the $name has something with the same joints under it', (look) => {
    expect(jointsOf(look.under.build())).toEqual(jointsOf(look.build()));
  });

  it('falls off once, in pieces', () => {
    const dino = new DinoModel(tyrantKing.id);
    const effects = new Effects();
    expect(dino.isBare).toBe(false);
    breakCrust(dino, effects);
    expect(dino.isBare).toBe(true);
    const pieces = effects.model.children.length;
    expect(pieces).toBeGreaterThan(0);
    for (let i = 0; i < 180; i++) effects.update(1 / 60);
    expect(effects.model.children).toHaveLength(0);
  });
});

describe('a herd', () => {
  /** Draws one dino with this share of its health, and tells how many effects that caused. */
  function effectsAt(enemy: EnemyDef, share: number): number {
    const wave = [{ enemy, count: 1, start: 0, interval: 0 }];
    const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
    applyCommand(world, { type: 'startWave' });
    const effects = new Effects();
    const { map } = world.level;
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    stepWorld(world);
    const [dino] = world.enemies;
    if (!dino) throw new Error('No dino came in');
    dino.health = enemy.health * share;
    for (let i = 0; i < 5; i++) herd.update(world, 1, 1 / 60);
    return effects.model.children.length;
  }

  it('breaks the crust of the Tyrant King below half his health, and not before', () => {
    expect(effectsAt(tyrantKing, 0.51)).toBe(0);
    expect(effectsAt(tyrantKing, 0.49)).toBeGreaterThan(0);
    expect(effectsAt(raptor, 0.1)).toBe(0);
  });
});
