import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { triceratops } from '../../src/data/enemies';
import { catapult } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { towerLook } from '../../src/render/towers';
import { RELEASE_SECONDS } from '../../src/render/towers/catapult';
import { applyCommand, stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const [bigBoulder] = catapult.upgrades;
const [quakeTrebuchet] = bigBoulder.upgrades;
/** What armor leaves of its boulder. */
const HIT = quakeTrebuchet.attack.damage - triceratops.armor;
const AT = { x: 7, y: 0 };

/** Steps until the first shots have landed, and sells the towers so that there are no more. */
function land(world: World): void {
  for (let i = 0; i < 100 && world.shots.every(({ age, duration }) => age < duration); i++)
    stepWorld(world);
  for (const { id } of world.towers) applyCommand(world, { type: 'sellTower', id });
}

const distances = (world: World) =>
  world.enemies.map(({ distance }) => Math.round(distance * 100) / 100);

describe('a quake', () => {
  it('throws back all it hits, quickly but not at once, and then they walk on', () => {
    const world = fight(quakeTrebuchet, AT, [5, 4, 3]);
    land(world);
    expect(world.enemies.map(({ health }) => triceratops.health - health)).toEqual([HIT, HIT, 0]);
    stepWorld(world);
    expect(distances(world)[0]).toBeCloseTo(4.94, 1);
    for (let i = 0; i < 9; i++) stepWorld(world);
    const [first, second, third] = distances(world);
    expect(first).toBeCloseTo(4.4, 1);
    expect(second).toBeCloseTo(3.4, 1);
    expect(third).toBeCloseTo(3, 1);
    const before = world.enemies[0]?.distance ?? 0;
    stepWorld(world);
    expect(world.enemies[0]?.distance).toBeGreaterThan(before);
  });

  it('throws no further when two come at once', () => {
    const world = fight(quakeTrebuchet, AT, [5]);
    applyCommand(world, { type: 'buildTower', tower: quakeTrebuchet.id, tile: { x: 7, y: 1 } });
    land(world);
    expect(world.enemies[0]?.health).toBe(triceratops.health - 2 * HIT);
    for (let i = 0; i < 12; i++) stepWorld(world);
    expect(distances(world)[0]).toBeCloseTo(4.4, 1);
  });

  it('is only for the trebuchet', () => {
    const world = fight(bigBoulder, AT, [5]);
    land(world);
    for (let i = 0; i < 12; i++) stepWorld(world);
    expect(distances(world)[0]).toBeCloseTo(5, 1);
  });

  it('cracks the ground when the boulder lands, which left from the sling', () => {
    const look = towerLook(quakeTrebuchet.id);
    const tower = look.create(quakeTrebuchet);
    tower.fire(1);
    tower.update(null, RELEASE_SECONDS - 1e-6);
    tower.model.updateMatrixWorld(true);
    const held = tower.model.getObjectByName('stone')?.getWorldPosition(new Vector3());

    const effects = new Effects();
    look.launch(effects, {
      thrower: 0,
      from: { x: 0, y: 0 },
      to: { x: 3 * Math.cos(1), y: 3 * Math.sin(1) },
      duration: 0.6,
      splashRadius: 1.6,
      lineLength: 0,
      follow: () => null,
    });
    expect(held?.distanceTo(effects.model.children[0]?.position ?? new Vector3())).toBeLessThan(
      0.02,
    );
    const count = () => effects.model.children.length;
    effects.update(0.599);
    expect(count()).toBe(2);
    effects.update(0.002);
    expect(count()).toBeGreaterThan(2);
    for (let i = 0; i < 150; i++) effects.update(1 / 60);
    expect(count()).toBe(0);
  });
});
