import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { spearThrower, tarSprayer } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Puffs } from '../../src/render/puffs';
import { Village } from '../../src/render/themes/jungle/village';
import { loadWorld, saveWorld } from '../../src/sim/save';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [, , bitterBrew] = tarSprayer.upgrades;
const [witchDoctor] = bitterBrew.upgrades;
const [harpooner, , poisonSpears] = spearThrower.upgrades;
const { harmPercent } = witchDoctor.attack.brew;
const MORE = 1 + harmPercent / 100;
const LITTLE_MORE = 1 + bitterBrew.attack.brew.harmPercent / 100;
const AT = { x: 7, y: 0 };
const tough: EnemyDef = { ...triceratops, health: 1000 };

/** A dino in the brew that another tower attacks, until that one has hit it once. */
function hitInBrew(brewer: TowerDef, attacker: TowerDef): World {
  const world = fight(brewer, AT, [5.5], tough);
  applyCommand(world, { type: 'buildTower', tower: brewer.id, tile: { x: 7, y: 1 } });
  const [, second] = world.towers;
  if (second) second.def = attacker;
  while (world.enemies[0]?.health === tough.health) stepWorld(world);
  return world;
}

const lost = (world: World) => tough.health - (world.enemies[0]?.health ?? 0);

describe('brew', () => {
  it('halves armor', () => {
    expect(lost(hitInBrew(tarSprayer, spearThrower))).toBeCloseTo(11 - 8);
    expect(lost(hitInBrew(bitterBrew, spearThrower))).toBeCloseTo((11 - 4) * LITTLE_MORE);
  });

  it('of a witch doctor takes all of it, and lets everything do more', () => {
    expect(lost(hitInBrew(witchDoctor, spearThrower))).toBeCloseTo(11 * MORE);
    expect(lost(hitInBrew(witchDoctor, harpooner))).toBeCloseTo(harpooner.attack.damage * MORE);
  });

  it('makes harm over time worse too', () => {
    const world = hitInBrew(witchDoctor, poisonSpears);
    const [, thrower] = world.towers;
    if (thrower) applyCommand(world, { type: 'sellTower', id: thrower.id });
    world.shots = [];
    const before = lost(world);
    for (let i = 0; i < 60; i++) stepWorld(world);
    expect(lost(world) - before).toBeCloseTo(poisonSpears.attack.poison.harmPerSecond * MORE);
  });

  it('works only in range, where the strongest one counts', () => {
    const world = fight(bitterBrew, AT, [5.5, 2], tough);
    stepWorld(world);
    const brews = () => world.enemies.map(({ brew }) => brew);
    expect(brews()).toEqual([bitterBrew.attack.brew, null]);
    applyCommand(world, { type: 'buildTower', tower: bitterBrew.id, tile: { x: 7, y: 1 } });
    const [, second] = world.towers;
    if (second) second.def = witchDoctor;
    stepWorld(world);
    expect(brews()).toEqual([witchDoctor.attack.brew, null]);
    for (const { id } of world.towers) applyCommand(world, { type: 'sellTower', id });
    stepWorld(world);
    expect(brews()).toEqual([null, null]);
  });

  it('goes on the same way in a saved game', () => {
    const world = fight(witchDoctor, AT, [5.5, 2]);
    stepWorld(world);
    expect(world.enemies[0]?.brew).not.toBeNull();
    const loaded = loadWorld(world.level, JSON.parse(JSON.stringify(saveWorld(world))));
    for (const each of [world, loaded]) for (let i = 0; i < 60; i++) stepWorld(each);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it.each([
    ['breaks armor off once', tough, 1],
    ['breaks nothing off a dino without armor', { ...tough, armor: 0 }, 0],
  ])('%s', (_, dino, pieces) => {
    const world = fight(bitterBrew, AT, [5.5], dino);
    const { map } = world.level;
    const effects = new Effects();
    let added = 0;
    const add = effects.add.bind(effects);
    effects.add = (effect) => {
      if (effect instanceof Puffs) added++;
      add(effect);
    };
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    for (let i = 0; i < 30; i++) {
      stepWorld(world);
      herd.update(world, 1, 1 / 60);
    }
    expect(added).toBe(pieces);
  });
});
