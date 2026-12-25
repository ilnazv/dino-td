import { Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { raptor, triceratops } from '../../src/data/enemies';
import { spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { Village } from '../../src/render/themes/jungle/village';
import { towerLook } from '../../src/render/towers';
import { RELEASE_SECONDS } from '../../src/render/towers/spear';
import type { GameEvent } from '../../src/sim/events';
import { loadWorld, type SavedWorld, saveWorld } from '../../src/sim/save';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [, , poisonSpears] = spearThrower.upgrades;
const [frogRider] = poisonSpears.upgrades;
const { harmPerSecond, seconds } = poisonSpears.attack.poison;
const AT = { x: 7, y: 0 };

function step(world: World, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) events.push(...stepWorld(world));
  return events;
}

/** Steps until the first shot has landed, and sells the tower so that there is no second one. */
function hitOnce(world: World): void {
  step(world, 0.25);
  expect(world.enemies.some(({ poison }) => poison)).toBe(true);
  applyCommand(world, { type: 'sellTower', id: 1 });
  world.shots = [];
}

const healthOf = (world: World) => world.enemies.map(({ health }) => Math.round(health * 10) / 10);

describe('poison', () => {
  it('takes health for a while, whatever the armor', () => {
    const world = fight(poisonSpears, AT, [5]);
    hitOnce(world);
    step(world, 5);
    // The spear itself does nothing to its armor.
    expect(poisonSpears.attack.damage - triceratops.armor).toBe(0);
    expect(healthOf(world)).toEqual([triceratops.health - harmPerSecond * seconds]);
    expect(world.enemies[0]).toMatchObject({ poison: null });
    expect(world.enemies[0]?.suffered).toBeCloseTo(harmPerSecond * seconds);
  });

  it('does not add up, but starts again with every hit', () => {
    const world = fight(poisonSpears, AT, [5]);
    step(world, 5);
    applyCommand(world, { type: 'sellTower', id: 1 });
    world.shots = [];
    const [dino] = world.enemies;
    expect(dino?.suffered).toBeGreaterThan(harmPerSecond * 4.5);
    expect(dino?.suffered).toBeLessThan(harmPerSecond * 5);
    step(world, 2.4);
    expect(dino?.poison).not.toBeNull();
  });

  it('gives way to a stronger one, but not to a weaker one', () => {
    const world = fight(poisonSpears, AT, [5], { ...triceratops, health: 5000 });
    hitOnce(world);
    applyCommand(world, { type: 'buildTower', tower: poisonSpears.id, tile: AT });
    applyCommand(world, { type: 'upgradeTower', id: 2, to: frogRider.id });
    step(world, 0.25);
    expect(world.enemies[0]?.poison?.poison).toEqual(frogRider.attack.poison);
    applyCommand(world, { type: 'sellTower', id: 2 });
    applyCommand(world, { type: 'buildTower', tower: poisonSpears.id, tile: AT });
    step(world, 1);
    expect(world.enemies[0]?.poison?.poison).toEqual(frogRider.attack.poison);
  });

  it('goes to dinos that have none first', () => {
    const world = fight(poisonSpears, AT, [5.5, 5.4, 5.3]);
    const targets = step(world, 1.4).flatMap((event) =>
      event.type === 'shotFired' ? [event.shot.targetId] : [],
    );
    expect(targets).toEqual([1, 2, 3]);
    expect(world.enemies.every(({ poison }) => poison)).toBe(true);
  });

  it('defeats a dino in the name of its tower, even once that is sold', () => {
    const world = fight(poisonSpears, AT, [5], { ...raptor, health: 20 });
    hitOnce(world);
    const { money } = world;
    const events = step(world, 2);
    expect(events).toContainEqual({
      type: 'dinoDefeated',
      enemy: { id: 1, def: expect.objectContaining({ id: raptor.id }) },
      tower: { id: 1, def: poisonSpears },
      reward: raptor.reward,
    });
    expect(world.money).toBe(money + raptor.reward);
    expect(world.enemies).toEqual([]);
  });

  it('of a frog rider spreads from a dead dino to those near it, and on from there', () => {
    const upgraded = (distances: readonly number[]) => {
      // It dies of the hit and 1.1 seconds of poison.
      const { damage, poison } = frogRider.attack;
      const health = damage + 1.1 * poison.harmPerSecond;
      const world = fight(frogRider, AT, distances, { ...raptor, health });
      hitOnce(world);
      return world;
    };
    const world = upgraded([5, 4, 3, 1.7]);
    step(world, 1.3);
    expect(world.enemies.map(({ id, poison }) => [id, Boolean(poison)])).toEqual([
      [2, true],
      [3, false],
      [4, false],
    ]);
    step(world, 5);
    // The third was near the second, but the last is too far from the third.
    expect(world.enemies.map(({ id, poison }) => [id, Boolean(poison)])).toEqual([[4, false]]);
  });

  it('of poison spears does not spread', () => {
    const world = fight(poisonSpears, AT, [5, 4.9], { ...raptor, health: 20 });
    hitOnce(world);
    step(world, 3);
    expect(world.enemies).toMatchObject([{ id: 2, poison: null, health: 20 }]);
  });

  it('goes on after loading a saved game', () => {
    const world = fight(frogRider, AT, [5, 4], { ...raptor, health: 40 });
    hitOnce(world);
    const saved = JSON.parse(JSON.stringify(saveWorld(world))) as SavedWorld;
    const loaded = loadWorld(world.level, saved);
    expect(loaded).toEqual(world);
    expect(step(loaded, 3)).toEqual(step(world, 3));
    expect(loaded).toEqual(world);
  });
});

describe('a poisoned dino', () => {
  it('turns green and fumes, but only flinches when it is hit', () => {
    const world = fight(poisonSpears, AT, [5]);
    const { map } = world.level;
    const effects = new Effects();
    const herd = new Herd(map.path, effects, new Quaternion(), new Village(map, effects));
    const draw = () => herd.update(world, 1, 1 / 60);
    const color = () => {
      let found = '';
      herd.model.children[0]?.traverse((part) => {
        if (!(part instanceof Mesh) || found) return;
        if (part.material instanceof MeshStandardMaterial)
          found = part.material.color.getHexString();
      });
      return found;
    };
    const fumes = () => {
      let count = 0;
      herd.fumes.model.traverse((part) => {
        if ('count' in part) count += Number(part.count);
      });
      return count;
    };
    draw();
    const clean = color();
    expect(fumes()).toBe(0);
    hitOnce(world);
    // The spear only gave it poison, as its armor took the damage.
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      stepWorld(world);
      draw();
      seen.add(color());
    }
    expect([...seen]).toEqual([expect.not.stringMatching(clean)]);
    expect(fumes()).toBeGreaterThan(5);
    for (let i = 0; i < 180; i++) stepWorld(world);
    draw();
    expect(color()).toBe(clean);
  });
});

describe('poison spears', () => {
  it.each([poisonSpears, frogRider])('of $name leave the hand that held them', (def) => {
    const heading = 0.7;
    const tower = towerLook(def.id).create(def);
    tower.fire(heading);
    tower.update(null, RELEASE_SECONDS);
    tower.model.updateMatrixWorld(true);
    const hand = tower.model.getObjectByName('spear')?.getWorldPosition(new Vector3());

    const effects = new Effects();
    towerLook(def.id).launch(effects, {
      thrower: 0,
      from: { x: 0, y: 0 },
      to: { x: 2 * Math.cos(heading), y: 2 * Math.sin(heading) },
      duration: 10,
      splashRadius: 0,
      lineLength: 0,
      follow: () => null,
    });
    const start = effects.model.children[0]?.position ?? new Vector3();
    expect(hand?.distanceTo(start)).toBeLessThan(0.02);
  });
});
