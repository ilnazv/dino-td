import { Group, MathUtils, type Quaternion } from 'three';
import { pointAt } from '../sim/path';
import { dinoStats } from '../sim/stats';
import type { Vec2 } from '../sim/types';
import type { EnemyView, WorldView } from '../sim/worldView';
import { DinoModel } from './dino';
import { Dripper } from './drip';
import type { Effects } from './effects';
import { Fall } from './fall';
import { HealthBar } from './healthBar';
import type { RoadEnd } from './themes/look';

interface Dino {
  /** Its health says how it left the world: at 0 or less it was defeated, otherwise it escaped. */
  readonly enemy: EnemyView;
  readonly body: DinoModel;
  readonly bar: HealthBar;
  readonly dripper: Dripper;
  /** Tiles walked along the path, as drawn. */
  distance: number;
  /** The health taken by each spear that is still on its way to it. */
  readonly spears: number[];
  /** Its health as drawn, which drops when a shot reaches it. */
  health: number;
  /** Seconds since that last dropped. */
  sinceHit: number;
}

/**
 * Draws the dinos. A spear does its damage when it is thrown, but here nothing shows until it arrives.
 * Then the dino's health bar drops and it flinches, or falls. By that time, a defeated one is already
 * gone from the world, so it keeps walking here until then.
 */
export class Herd {
  readonly model = new Group();
  private readonly dinos = new Map<number, Dino>();
  private readonly path: readonly Vec2[];
  private readonly effects: Effects;
  private readonly facing: Quaternion;
  private readonly roadEnd: RoadEnd;

  /** `facing` is the camera's rotation, for the health bars. */
  constructor(path: readonly Vec2[], effects: Effects, facing: Quaternion, roadEnd: RoadEnd) {
    this.path = path;
    this.effects = effects;
    this.facing = facing;
    this.roadEnd = roadEnd;
  }

  /** Moves every dino. `blend` is how far to draw between the previous step (0) and the latest (1). */
  update(world: WorldView, blend: number, seconds: number): void {
    const alive = new Set(world.enemies);
    for (const enemy of world.enemies) {
      const dino = this.dinos.get(enemy.id) ?? this.add(world, enemy);
      dino.distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      this.place(dino);
    }
    for (const dino of this.dinos.values()) {
      dino.sinceHit += seconds;
      const { speed, slowPercent, health } = dino.enemy;
      if (alive.has(dino.enemy) || health > 0) continue;
      dino.distance += speed * (1 - slowPercent / 100) * seconds;
      this.place(dino);
    }
  }

  /**
   * Shows what hits did to the dinos, and lets go of those that are defeated or escaped. Call after new
   * spears have been counted.
   */
  settle(world: WorldView): void {
    const alive = new Set(world.enemies);
    for (const [id, dino] of this.dinos) {
      const { enemy, body, bar, spears, distance } = dino;
      const health = spears.reduce((sum, harm) => sum + harm, enemy.health);
      if (health < dino.health) dino.sinceHit = 0;
      dino.health = health;
      const defeated = health <= 0;
      const escaped = enemy.health > 0 && !alive.has(enemy);
      // One that falls or leaves does not flinch as well, or it would be stuck like that.
      const sinceHit = defeated || escaped ? Number.POSITIVE_INFINITY : dino.sinceHit;
      body.paint(enemy.slowPercent > 0, sinceHit);
      body.flinch(sinceHit);
      const { x, z } = body.model.position;
      bar.update(x, z, health / dinoStats(world, enemy).health);
      if (!defeated && !escaped) continue;
      this.dinos.delete(id);
      this.model.remove(body.model, bar.model);
      if (defeated) {
        this.effects.add(new Fall(body.model, enemy.def.id, id % 2 === 0 ? 1 : -1));
      } else {
        this.roadEnd.enter(body, enemy, distance, world);
      }
    }
  }

  /** Where a dino is, or null once it is gone. */
  positionOf(id: number): Vec2 | null {
    const at = this.dinos.get(id)?.body.model.position;
    return at ? { x: at.x, y: at.z } : null;
  }

  /** `harm` is the health that the spear takes from the dino. */
  spearThrown(id: number, harm: number): void {
    this.dinos.get(id)?.spears.push(harm);
  }

  spearLanded(id: number, harm: number): void {
    const spears = this.dinos.get(id)?.spears;
    const index = spears?.indexOf(harm) ?? -1;
    if (index >= 0) spears?.splice(index, 1);
  }

  clear(): void {
    this.dinos.clear();
    this.model.clear();
  }

  private add(world: WorldView, enemy: EnemyView): Dino {
    const { id } = enemy.def;
    const dino: Dino = {
      enemy,
      body: new DinoModel(id),
      bar: new HealthBar(id, this.facing),
      dripper: new Dripper(),
      distance: 0,
      spears: [],
      health: dinoStats(world, enemy).health,
      sinceHit: Number.POSITIVE_INFINITY,
    };
    this.dinos.set(enemy.id, dino);
    this.model.add(dino.body.model, dino.bar.model);
    return dino;
  }

  private place({ enemy, body, dripper, distance }: Dino): void {
    const point = pointAt(this.path, distance);
    const slowed = enemy.slowPercent > 0;
    body.model.position.set(point.x, 0, point.y);
    body.model.rotation.y = -point.heading;
    body.walk(distance);
    dripper.update(body.model, distance, slowed, this.effects);
  }
}
