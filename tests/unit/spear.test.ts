import { Group, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { spearThrower } from '../../src/data/towers';
import { Burst, Effects } from '../../src/render/effects';
import { createTower } from '../../src/render/tower';
import { SpearFlight } from '../../src/render/towers/spear';

const FRAME = 1 / 60;

/** Where the spear in the thrower's hand points and whether it can be seen. */
function heldSpear(tower: Group): { heading: number; ready: boolean } {
  tower.updateMatrixWorld(true);
  const top = tower.children.at(-1);
  const spear = top?.children.at(-1)?.children.at(-1);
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
});

describe('a flying spear', () => {
  it('points the way it moves and hits a target that keeps moving', () => {
    const target = { x: 2, y: 0 };
    const onHit = vi.fn();
    const from = { x: 0, y: 0 };
    const flight = new SpearFlight({
      from,
      to: target,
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

  it('ends in a burst, which then clears itself away', () => {
    const effects = new Effects();
    const to = { x: 1, y: 0 };
    const onHit = (at: Vector3) => effects.add(new Burst(at));
    effects.add(
      new SpearFlight({ from: { x: 0, y: 0 }, to, duration: 0.1, follow: () => null, onHit }),
    );
    effects.update(0.1);
    expect(effects.model.children).toHaveLength(1);
    effects.update(0);
    expect(effects.model.children).toHaveLength(1);
    effects.update(0.5);
    expect(effects.model.children).toHaveLength(0);
  });
});
