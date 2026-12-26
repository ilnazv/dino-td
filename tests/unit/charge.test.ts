import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { pachycephalosaurus, triceratops } from '../../src/data/enemies';
import { catapult, spearThrower, tarSprayer } from '../../src/data/towers';
import { DinoModel } from '../../src/render/dino';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { STEP_SECONDS, toSteps } from '../../src/sim/time';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { applyCommand, type Enemy, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { fasterPercent, seconds } = pachycephalosaurus.charge;
const AT = { x: 7, y: 0 };
/** As slow as `fight` makes its dinos. */
const SLOW = 0.01;
const FAST = SLOW * (1 + fasterPercent / 100);
const strong: EnemyDef = { ...pachycephalosaurus, health: 5000 };

function step(world: World, steps = 1) {
  return Array.from({ length: steps }, () => stepWorld(world)).flat();
}

function first(world: World): Enemy {
  const [enemy] = world.enemies;
  if (!enemy) throw new Error('No dino is left');
  return enemy;
}

/** Tiles per second in the next step. */
function speedNow(world: World): number {
  const { distance } = first(world);
  step(world);
  return (first(world).distance - distance) / STEP_SECONDS;
}

/** Steps until it charges, and says whether it does so within a while. */
function untilCharge(world: World, steps = 300): boolean {
  for (let i = 0; i < steps; i++) {
    if (step(world).some(({ type }) => type === 'dinoCharged')) return true;
  }
  return false;
}

const start = (tower: TowerDef, dino = strong) => fight(tower, AT, [5], dino);

describe('a Pachycephalosaurus', () => {
  it('runs for a while after the first hit, and never again', () => {
    const world = start(spearThrower);
    expect(speedNow(world)).toBeCloseTo(SLOW);
    expect(untilCharge(world)).toBe(true);
    for (let i = 0; i < toSteps(seconds); i++) expect(speedNow(world)).toBeCloseTo(FAST);
    expect(speedNow(world)).toBeCloseTo(SLOW);
    // More spears hit it all the time.
    const { health } = first(world);
    expect(untilCharge(world)).toBe(false);
    expect(first(world).health).toBeLessThan(health);
  });

  it('does not charge when a hit does no harm or defeats it', () => {
    expect(untilCharge(start(spearThrower, { ...strong, armor: 100 }))).toBe(false);
    const world = start(spearThrower, { ...strong, health: 1 });
    expect(untilCharge(world)).toBe(false);
    expect(world.enemies).toEqual([]);
  });

  it('does not charge because of poison, lava or hornets', () => {
    const { attack: spear, upgrades } = spearThrower;
    const world = start(spearThrower);
    applyCommand(world, { type: 'sellTower', id: 1 });
    const tower = { id: 1, def: spearThrower };
    const { poison } = upgrades[2].attack;
    first(world).poison = { poison, tower, stepsLeft: toSteps(poison.seconds) };
    expect(untilCharge(world, 60)).toBe(false);
    expect(first(world).health).toBeLessThan(strong.health);
    expect(spear.kind).toBe('direct');

    const lava = tarSprayer.upgrades.find(({ attack }) => 'burns' in attack);
    const burning = start(lava ?? tarSprayer);
    expect(untilCharge(burning, 60)).toBe(false);
    expect(first(burning).health).toBeLessThan(strong.health);

    const nest = catapult.upgrades.find(({ attack }) => 'swarm' in attack);
    // Its armor stops the nest itself but not the hornets.
    const stung = start(nest ?? catapult, { ...strong, armor: 5 });
    const swarm = nest && 'swarm' in nest.attack ? nest.attack.swarm : null;
    applyCommand(stung, { type: 'sellTower', id: 1 });
    if (!nest || !swarm) throw new Error('No hornets');
    stung.swarms = [
      { id: 1, swarm, tower: { id: 1, def: nest }, at: { x: 5, y: 0 }, stepsLeft: 90 },
    ];
    expect(untilCharge(stung, 60)).toBe(false);
    expect(first(stung).health).toBeLessThan(strong.health);
  });

  it('is not slowed by tar while it charges, but is stopped when it is held', () => {
    const world = start(tarSprayer);
    const slowed = SLOW * (1 - tarSprayer.attack.slowPercent / 100);
    expect(speedNow(world)).toBeCloseTo(slowed);
    first(world).charging = 60;
    for (let i = 0; i < 60; i++) expect(speedNow(world)).toBeCloseTo(FAST);
    expect(speedNow(world)).toBeCloseTo(slowed);
    first(world).charging = 60;
    first(world).held = 60;
    expect(speedNow(world)).toBe(0);
  });

  it('goes on the same way in a saved game', () => {
    const world = start(spearThrower);
    untilCharge(world);
    step(world, 30);
    const loaded = loadWorld(world.level, structuredClone(saveWorld(world)));
    step(world, 200);
    step(loaded, 200);
    expect(saveWorld(loaded)).toEqual(saveWorld(world));
  });

  it('is the only one that does so', () => {
    expect(untilCharge(start(spearThrower, { ...triceratops, armor: 0 }))).toBe(false);
  });

  it('is drawn with its head down, and kicks up dust once, not while paused', () => {
    const world = start(spearThrower);
    untilCharge(world);
    const effects = new Effects();
    const { map } = world.level;
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    const before = effects.model.children.length;
    herd.update(world, 1, 0);
    herd.update(world, 1, 0);
    expect(effects.model.children.length).toBe(before);
    for (let i = 0; i < 20; i++) herd.update(world, 1, STEP_SECONDS);
    expect(effects.model.children.length).toBe(before + 1);

    const [walking, charging] = [new DinoModel(strong.id), new DinoModel(strong.id)];
    charging.charge(1);
    for (const dino of [walking, charging]) dino.walk(0.01);
    const pitch = ({ model }: DinoModel) => model.children[0]?.rotation.z ?? 0;
    expect(pitch(charging)).toBeLessThan(pitch(walking));
  });
});
