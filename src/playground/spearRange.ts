import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { spearThrower } from '../data/towers';
import { Burst, Effects } from '../render/effects';
import { SpearFlight } from '../render/spear';
import { createTower } from '../render/tower';
import { SPEAR_SECONDS } from '../sim/combat';
import type { Figure } from './modelView';

/** Tiles from the tower to the target. */
const DISTANCE = 1.7;

/** A spear thrower that attacks a dummy moving back and forth around it. */
export function createSpearRange(): Figure {
  const model = new Group();
  const tower = createTower('spear');
  const effects = new Effects();
  const dummy = new Mesh(
    new BoxGeometry(0.3, 0.7, 0.3),
    new MeshStandardMaterial({ color: 0xc8643c, flatShading: true }),
  );
  dummy.castShadow = true;
  model.add(tower.model, effects.model);

  let last = 0;
  let throws = 0;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    const heading = Math.sin(time * 0.8) * 1.2;
    dummy.position.set(Math.cos(heading) * DISTANCE, 0.35, Math.sin(heading) * DISTANCE);
    model.add(dummy);
    tower.update(heading, seconds);
    effects.update(seconds);
    if (time * spearThrower.shotsPerSecond < throws) return;
    throws = Math.floor(time * spearThrower.shotsPerSecond) + 1;
    tower.fire(heading);
    const follow = () => ({ x: dummy.position.x, y: dummy.position.z });
    effects.add(
      new SpearFlight({
        from: { x: 0, y: 0 },
        to: follow(),
        duration: SPEAR_SECONDS,
        follow,
        onHit: (at) => effects.add(new Burst(at)),
      }),
    );
  };
  return { model, animate };
}
