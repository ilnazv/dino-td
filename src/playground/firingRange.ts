import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { Effects } from '../render/effects';
import { launch } from '../render/launch';
import { createTower } from '../render/tower';
import { SPEAR_SECONDS } from '../sim/combat';
import type { CatapultDef, SpearDef } from '../sim/types';
import type { Figure } from './modelView';

/** Tiles from the tower to the target. */
const DISTANCE = 1.7;
/** Furthest the target moves to either side, in radians. */
const SWAY = 1.2;

/** A tower that attacks a dummy moving back and forth around it. */
export function createFiringRange(def: SpearDef | CatapultDef): Figure {
  const model = new Group();
  const tower = createTower(def.kind);
  const effects = new Effects();
  const dummy = new Mesh(
    new BoxGeometry(0.3, 0.7, 0.3),
    new MeshStandardMaterial({ color: 0xc8643c, flatShading: true }),
  );
  dummy.castShadow = true;
  model.add(tower.model, effects.model);
  const isCatapult = def.kind === 'catapult';
  // Stones land where the target was, so they only hit a slow one.
  const swaySpeed = isCatapult ? 0.25 : 0.8;

  let last = 0;
  let shots = 0;
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    const heading = Math.sin(time * swaySpeed) * SWAY;
    dummy.position.set(Math.cos(heading) * DISTANCE, 0.35, Math.sin(heading) * DISTANCE);
    model.add(dummy);
    tower.update(heading, seconds);
    effects.update(seconds);
    if (time * def.shotsPerSecond < shots) return;
    shots = Math.floor(time * def.shotsPerSecond) + 1;
    tower.fire(heading);
    const follow = () => ({ x: dummy.position.x, y: dummy.position.z });
    launch(effects, {
      from: { x: 0, y: 0 },
      to: follow(),
      duration: isCatapult ? def.flightTime : SPEAR_SECONDS,
      splashRadius: isCatapult ? def.splashRadius : undefined,
      follow,
    });
  };
  return { model, animate };
}
