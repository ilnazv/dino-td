import { Group, MathUtils, type Quaternion } from 'three';
import { pathLength, pointAt } from '../sim/path';
import { dinoStats } from '../sim/stats';
import type { Vec2 } from '../sim/types';
import type { EnemyView, WorldView } from '../sim/worldView';
import { DefeatShow } from './defeat';
import { type Coat, DinoModel } from './dino';
import { Dripper } from './drip';
import type { Effects } from './effects';
import { Fumes } from './fumes';
import { HealthBar } from './healthBar';
import { TarHands } from './tarHands';
import type { DinoChoice, RoadEnd } from './themes/look';

/** Sums of small numbers are not exact. */
const ROUNDING = 1e-6;

interface Dino {
  /** Its health says how it left the world: at 0 or less it was defeated, otherwise it escaped. */
  readonly enemy: EnemyView;
  readonly body: DinoModel;
  readonly bar: HealthBar;
  readonly dripper: Dripper;
  /** Tiles walked along the path, as drawn. */
  distance: number;
  /** Its health in the previous frame, with what it lost to harm over time, to notice when a hit takes some. */
  health: number;
  /** Seconds since that last happened. */
  sinceHit: number;
  /** Whether tar held it in the previous frame. */
  held: boolean;
  /** The part of the next bit of fumes that is due, and the same for flames. */
  fumes: number;
  flames: number;
}

/** What a dino is covered in. Only one thing shows at a time, the worst first. */
function coatOf({ poison, burning, slowPercent }: EnemyView): Coat | null {
  if (poison) return 'poison';
  if (burning > 0) return 'hot';
  return slowPercent > 0 ? 'tar' : null;
}

/**
 * Draws the dinos. When one loses health, it flinches and its health bar drops. One that leaves the
 * world goes down, if it was defeated, or else goes on into what stands at the end of the road.
 */
export class Herd {
  readonly model = new Group();
  /** Drawn on its own, next to the dinos. */
  readonly fumes = new Fumes();
  private readonly dinos = new Map<number, Dino>();
  private readonly path: readonly Vec2[];
  private readonly effects: Effects;
  private readonly facing: Quaternion;
  private readonly roadEnd: RoadEnd;
  private readonly looks: DinoChoice;

  /** `facing` is the camera's rotation, for the health bars. `looks` is the theme's choice. */
  constructor(
    path: readonly Vec2[],
    effects: Effects,
    facing: Quaternion,
    roadEnd: RoadEnd,
    looks: DinoChoice = {},
  ) {
    this.path = path;
    this.effects = effects;
    this.facing = facing;
    this.roadEnd = roadEnd;
    this.looks = looks;
  }

  /**
   * Moves every dino, shows what hits did to them, and lets go of those that are defeated or escaped.
   * `blend` is how far to draw between the previous step (0) and the latest (1).
   */
  update(world: WorldView, blend: number, seconds: number): void {
    const alive = new Set(world.enemies);
    for (const enemy of world.enemies) {
      const dino = this.dinos.get(enemy.id) ?? this.add(world, enemy);
      dino.distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      this.place(dino);
    }
    for (const [id, dino] of this.dinos) {
      const { enemy, body, bar, distance } = dino;
      const health = enemy.health + enemy.suffered;
      dino.sinceHit = health < dino.health - ROUNDING ? 0 : dino.sinceHit + seconds;
      dino.health = health;
      const defeated = enemy.health <= 0;
      const escaped = !defeated && !alive.has(enemy);
      // One that falls or leaves does not flinch as well, or it would be stuck like that.
      const sinceHit = defeated || escaped ? Number.POSITIVE_INFINITY : dino.sinceHit;
      body.paint(coatOf(enemy), sinceHit);
      body.flinch(sinceHit);
      const { x, z } = body.model.position;
      bar.update(x, z, enemy.health / dinoStats(world, enemy).health);
      const at = body.model.position;
      if (enemy.poison) dino.fumes = this.fumes.rise('poison', at, dino.fumes, seconds);
      if (enemy.burning > 0) dino.flames = this.fumes.rise('fire', at, dino.flames, seconds);
      if (enemy.held > 0 && !dino.held) this.hold(dino);
      dino.held = enemy.held > 0;
      if (!defeated && !escaped) continue;
      this.dinos.delete(id);
      this.model.remove(body.model, bar.model);
      if (defeated) {
        const spreads = enemy.poison?.poison.spreads;
        if (spreads) this.fumes.burst(body.model.position, spreads);
        const { defeats } = body.look;
        const defeat = defeats[id % defeats.length] ?? defeats[0];
        this.effects.add(new DefeatShow(body, defeat, id % 2 === 0 ? 1 : -1));
      } else {
        this.roadEnd.enter(body, enemy, distance, world);
      }
    }
    this.fumes.update(seconds);
  }

  /** Where a dino is, or null once it is gone. */
  positionOf(id: number): Vec2 | null {
    const at = this.dinos.get(id)?.body.model.position;
    return at ? { x: at.x, y: at.z } : null;
  }

  /** Tiles between the end of the path and the dino closest to it, or Infinity if there is none. */
  nearestToEnd(): number {
    const furthest = Math.max(...[...this.dinos.values()].map(({ distance }) => distance));
    return pathLength(this.path) - furthest;
  }

  clear(): void {
    this.dinos.clear();
    this.model.clear();
    this.fumes.clear();
  }

  private add(world: WorldView, enemy: EnemyView): Dino {
    const { id } = enemy.def;
    const body = new DinoModel(id, this.looks[id]);
    const dino: Dino = {
      enemy,
      body,
      bar: new HealthBar(body.look.healthBar, this.facing),
      dripper: new Dripper(),
      distance: 0,
      health: dinoStats(world, enemy).health,
      sinceHit: Number.POSITIVE_INFINITY,
      held: false,
      fumes: 0,
      flames: 0,
    };
    this.dinos.set(enemy.id, dino);
    this.model.add(dino.body.model, dino.bar.model);
    return dino;
  }

  /** Shows tar holding on to its feet for as long as that lasts. */
  private hold({ enemy, body }: Dino): void {
    const { halfWidth, scale } = body.look;
    const isHeld = () => enemy.held > 0 && this.dinos.has(enemy.id);
    this.effects.add(new TarHands(body.model.position, halfWidth * scale, isHeld));
  }

  private place({ enemy, body, dripper, distance }: Dino): void {
    const point = pointAt(this.path, distance);
    const drips = coatOf(enemy) === 'tar';
    body.model.position.set(point.x, 0, point.y);
    body.model.rotation.y = -point.heading;
    body.walk(distance);
    dripper.update(body.model, distance, drips, this.effects);
  }
}
