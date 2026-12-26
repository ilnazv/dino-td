import { Group, Vector3 } from 'three';
import type { Launch } from '../render/towers/look';
import type { Battle, Fighter, Foe } from './battle';
import { type ShotOption, type ThrowLook, type ThrowMove, ThrowTower } from './rig';

export interface ThrowPlan {
  readonly look: ThrowLook;
  readonly move: ThrowMove;
  /** What lies in its hand or basket. */
  readonly load: ShotOption['create'];
  readonly release: number;
  readonly perSecond: number;
  readonly range: number;
  readonly flight: number;
  readonly splash?: number;
  /** Where it stands on its tile. */
  readonly at?: Vector3;
  readonly scale?: number;
  /** Which of the dinos in range it aims at. The first one is furthest along. */
  readonly pick?: (foes: readonly Foe[]) => Foe | undefined;
  readonly launch: (
    battle: Battle,
    shot: Launch,
    start: Vector3,
    release: number,
    foe: Foe,
  ) => void;
  /** Called when the shot arrives. */
  readonly land?: (battle: Battle, foe: Foe, at: Vector3) => void;
}

/** Something on a tower that aims and throws. */
export class Thrower implements Fighter {
  readonly model = new Group();
  private readonly tower: ThrowTower;
  private readonly spare: ThrowTower;
  private readonly at: Vector3;
  private readonly scale: number;
  private cooldown = Math.random() * 0.3;
  private landing: { left: number; foe: Foe; to: Vector3 }[] = [];

  constructor(private readonly plan: ThrowPlan) {
    const { look, move, load, at = new Vector3(), scale = 1 } = plan;
    const shot = { name: '', note: '', create: load, launch: () => {} };
    this.tower = new ThrowTower(look, move, shot);
    this.spare = new ThrowTower(look, move, shot);
    this.at = at;
    this.scale = scale;
    this.model.position.copy(at);
    this.model.scale.setScalar(scale);
    this.model.add(this.tower.model);
  }

  update(battle: Battle, seconds: number): void {
    const { plan, at, tower } = this;
    this.landing = this.landing.filter((shot) => {
      shot.left -= seconds;
      if (shot.left > 0) return true;
      plan.land?.(battle, shot.foe, shot.to);
      return false;
    });
    const foes = battle.inRange(plan.range).filter(({ health }) => health > 0);
    const foe = plan.pick ? plan.pick(foes) : foes[0];
    const heading = foe ? Math.atan2(foe.lane - at.z, foe.x - at.x) : null;
    tower.update(heading, seconds);
    this.cooldown -= seconds;
    if (!foe || heading === null || this.cooldown > 0) return;
    this.cooldown = 1 / plan.perSecond;
    tower.fire(heading);
    const start = this.spare.releasePoint(heading, plan.release).multiplyScalar(this.scale).add(at);
    const to = foe.at;
    const shot: Launch = {
      from: { x: at.x, y: at.z },
      to,
      duration: plan.flight,
      splashRadius: plan.splash ?? 0,
      follow: () => foe.at,
    };
    plan.launch(battle, shot, start, Math.min(plan.release, plan.flight / 2), foe);
    this.landing.push({ left: plan.flight, foe, to: new Vector3(to.x, 0, to.y) });
  }
}

/** Several things that share a tile. `also` runs in every frame, for what moves by itself. */
export function together(
  parts: readonly Fighter[],
  still: readonly import('three').Object3D[] = [],
  also: (battle: Battle, seconds: number, clock: number) => void = () => {},
): Fighter {
  const model = new Group();
  model.add(...still, ...parts.map((part) => part.model));
  let clock = 0;
  return {
    model,
    update(battle, seconds) {
      clock += seconds;
      for (const part of parts) part.update(battle, seconds);
      also(battle, seconds, clock);
    },
  };
}
