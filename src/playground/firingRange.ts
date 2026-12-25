import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { Effects } from '../render/effects';
import { createTower } from '../render/tower';
import { towerLook } from '../render/towers';
import type { DirectAttack, LobbedAttack, TowerDef } from '../sim/types';
import type { Figure } from './modelView';

/** Tiles from the tower to the target. */
const DISTANCE = 1.7;
/** Furthest the target moves to either side, in radians. */
const SWAY = 1.2;

/** A tower that attacks a dummy moving back and forth around it. */
export function createFiringRange(def: TowerDef, attack: DirectAttack | LobbedAttack): Figure {
  const model = new Group();
  const tower = createTower(def.id, def);
  const effects = new Effects();
  const dummy = new Mesh(
    new BoxGeometry(0.3, 0.7, 0.3),
    new MeshStandardMaterial({ color: 0xc8643c, flatShading: true }),
  );
  dummy.castShadow = true;
  model.add(tower.model, effects.model);
  const isLobbed = attack.kind === 'lobbed';
  // Lobbed shots land where the target was, so they only hit a slow one.
  const swaySpeed = isLobbed ? 0.25 : 0.8;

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
    const { throwers = 1 } = attack;
    const perSecond = attack.shotsPerSecond * throwers;
    if (time * perSecond < shots) return;
    shots = Math.floor(time * perSecond) + 1;
    const thrower = (shots - 1) % throwers;
    tower.fire(heading, thrower);
    const follow = () => ({ x: dummy.position.x, y: dummy.position.z });
    towerLook(def.id).launch(effects, {
      thrower,
      from: { x: 0, y: 0 },
      to: follow(),
      duration: attack.flightTime,
      splashRadius: attack.kind === 'lobbed' ? attack.splashRadius : 0,
      lineLength: (attack.kind === 'direct' && attack.line?.length) || 0,
      follow,
    });
  };
  return { model, animate };
}
