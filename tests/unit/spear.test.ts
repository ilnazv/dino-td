import { Group, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { spearThrower } from '../../src/data/towers';
import { Effects } from '../../src/render/effects';
import { createTower } from '../../src/render/tower';
import {
  Hunter,
  RELEASE_SECONDS,
  releasePoint,
  SpearFlight,
  spearLook,
} from '../../src/render/towers/spear';

const FRAME = 1 / 60;

/** Where the spear in the thrower's hand points and whether it can be seen. */
function heldSpear(tower: Group): { heading: number; ready: boolean } {
  tower.updateMatrixWorld(true);
  const spear = tower.getObjectByName('spear');
  if (!spear) throw new Error('The thrower has no spear');
  const along = spear.localToWorld(new Vector3(1, 0, 0)).sub(spear.localToWorld(new Vector3()));
  return {
    heading: Math.atan2(along.z, along.x),
    ready: spear.visible && spear.scale.x > 0.99,
  };
}

describe('a spear thrower', () => {
  it('faces its target, throws, and has a new spear before the next throw', () => {
    const tower = createTower(spearThrower.id, spearThrower);
    tower.update(null, FRAME);
    expect(heldSpear(tower.model).ready).toBe(true);

    tower.fire(2);
    expect(heldSpear(tower.model).heading).toBeCloseTo(2);
    tower.update(2, 0.1);
    expect(heldSpear(tower.model).ready).toBe(false);
    tower.update(2, 1 / spearThrower.attack.shotsPerSecond - 0.1 - FRAME);
    expect(heldSpear(tower.model).ready).toBe(true);
  });

  it('turns the short way round, and not at all while time stands still', () => {
    const tower = createTower(spearThrower.id, spearThrower);
    tower.update(3, 0);
    expect(heldSpear(tower.model).heading).toBeCloseTo(3);
    tower.update(-3, 0);
    expect(heldSpear(tower.model).heading).toBeCloseTo(3);
    for (let i = 0; i < 40; i++) {
      tower.update(-3, FRAME);
      expect(Math.abs(heldSpear(tower.model).heading)).toBeGreaterThan(2.99);
    }
    expect(heldSpear(tower.model).heading).toBeCloseTo(-3);
  });

  it('keeps its spear level and on target through the whole throw', () => {
    const tower = createTower(spearThrower.id, spearThrower);
    tower.fire(1);
    for (let i = 0; i < 30; i++) {
      tower.update(1, FRAME);
      const { heading, ready } = heldSpear(tower.model);
      if (ready) expect(heading).toBeCloseTo(1);
    }
  });

  it('lets go of its spear where the flying one starts', () => {
    const thrower = new Hunter();
    thrower.model.position.set(3, 0, 2);
    thrower.fire(2);
    thrower.update(null, RELEASE_SECONDS);
    const hand = thrower.model.localToWorld(thrower.hand());
    expect(releasePoint({ x: 3, y: 2 }, 2).distanceTo(hand)).toBeLessThan(0.001);
  });
});

describe('a flying spear', () => {
  it('points the way it moves and hits a target that keeps moving', () => {
    const target = { x: 2, y: 0 };
    const onHit = vi.fn();
    const flight = new SpearFlight({
      start: new Vector3(0, 1.3, 0),
      to: target,
      delay: 0,
      duration: 0.15,
      follow: () => target,
      onHit,
    });
    // Its direction must not depend on where the scene puts it, as in the Playground.
    const elsewhere = new Group();
    elsewhere.position.set(5, 0, 5);
    elsewhere.add(flight.model);
    let before = flight.model.position.clone();
    for (let i = 0; i < 8; i++) {
      flight.update(FRAME);
      const moved = flight.model.position.clone().sub(before).normalize();
      expect(moved.dot(flight.model.getWorldDirection(new Vector3()))).toBeGreaterThan(0.98);
      before = flight.model.position.clone();
    }
    expect(onHit).not.toHaveBeenCalled();
    target.y = 0.4;
    expect(flight.update(FRAME * 2)).toBe(false);
    expect(onHit).toHaveBeenCalledOnce();
    expect(flight.model.position).toMatchObject({ x: 2, z: 0.4 });
  });

  it('arrives in time, leaves splinters, and clears everything away', () => {
    const effects = new Effects();
    const to = { x: 1.5, y: 0 };
    const count = () => effects.model.children.length;
    spearLook.launch(effects, {
      thrower: 0,
      from: { x: 0, y: 0 },
      to,
      duration: 0.15,
      splashRadius: 0,
      lineLength: 0,
      follow: () => to,
    });
    // The spear and its trail.
    expect(count()).toBe(2);
    effects.update(0.14);
    expect(count()).toBe(2);
    // The trail stays for a moment, with a flash and splinters.
    effects.update(0.02);
    expect(count()).toBe(3);
    for (let i = 0; i < 60; i++) effects.update(FRAME);
    expect(count()).toBe(0);
  });

  it.each([0.001, 1 / 60])('still arrives in time with only %s seconds left', (duration) => {
    const effects = new Effects();
    const to = { x: 1, y: 0 };
    const from = { x: 0, y: 0 };
    spearLook.launch(effects, {
      thrower: 0,
      from,
      to,
      duration,
      splashRadius: 0,
      lineLength: 0,
      follow: () => null,
    });
    effects.update(duration);
    expect(effects.model.children.some((model) => model instanceof Group)).toBe(false);
  });
});
