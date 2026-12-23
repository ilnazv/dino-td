import { Group, MathUtils, type Quaternion } from 'three';
import { pathLength, pointAt } from '../sim/path';
import type { Vec2 } from '../sim/types';
import type { Enemy, World } from '../sim/world';
import { DinoModel } from './dino';
import { Dripper } from './drip';
import type { Effects } from './effects';
import { Fall } from './fall';
import { HealthBar } from './healthBar';
import { Raid } from './raid';

interface Dino {
  /** Its health says how it left the world: at 0 or less it was defeated, otherwise it escaped. */
  readonly enemy: Enemy;
  readonly body: DinoModel;
  readonly bar: HealthBar;
  readonly dripper: Dripper;
  /** Tiles walked along the path, as drawn. */
  distance: number;
  /** Spears on their way to it. */
  spears: number;
}

/**
 * Draws the dinos. A spear does its damage when it is thrown, so a dino it defeats is already gone
 * from the world while the spear flies. It keeps walking here until the spear arrives, and then falls.
 */
export class Herd {
  readonly model = new Group();
  private readonly dinos = new Map<number, Dino>();
  private readonly path: readonly Vec2[];
  private readonly effects: Effects;
  private readonly facing: Quaternion;

  /** `facing` is the camera's rotation, for the health bars. */
  constructor(path: readonly Vec2[], effects: Effects, facing: Quaternion) {
    this.path = path;
    this.effects = effects;
    this.facing = facing;
  }

  /** Moves every dino. `blend` is how far to draw between the previous step (0) and the latest (1). */
  update(world: World, blend: number, seconds: number): void {
    const alive = new Set(world.enemies);
    for (const enemy of world.enemies) {
      const dino = this.dinos.get(enemy.id) ?? this.add(enemy);
      dino.distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      this.place(dino);
      const { x, z } = dino.body.model.position;
      dino.bar.update(x, z, enemy.health / enemy.def.health);
    }
    for (const dino of this.dinos.values()) {
      const { speed, slowPercent, health } = dino.enemy;
      if (alive.has(dino.enemy) || health > 0) continue;
      dino.distance += speed * (1 - slowPercent / 100) * seconds;
      dino.bar.model.visible = false;
      this.place(dino);
    }
  }

  /** Lets go of dinos that left the world. Call after new spears have been counted. */
  settle(world: World): void {
    const alive = new Set(world.enemies);
    for (const [id, { enemy, body, bar, spears, distance }] of this.dinos) {
      if (alive.has(enemy)) continue;
      const defeated = enemy.health <= 0;
      if (defeated && spears > 0) continue;
      this.dinos.delete(id);
      this.model.remove(body.model, bar.model);
      if (defeated) {
        this.effects.add(new Fall(body.model, enemy.def.kind, id % 2 === 0 ? 1 : -1));
      } else {
        const exit = pointAt(this.path, pathLength(this.path));
        this.effects.add(new Raid(body, enemy.speed, exit, distance));
      }
    }
  }

  /** Where a dino is, or null once it is gone. */
  positionOf(id: number): Vec2 | null {
    const at = this.dinos.get(id)?.body.model.position;
    return at ? { x: at.x, y: at.z } : null;
  }

  spearThrown(id: number): void {
    const dino = this.dinos.get(id);
    if (dino) dino.spears++;
  }

  spearLanded(id: number): void {
    const dino = this.dinos.get(id);
    if (dino) dino.spears--;
  }

  clear(): void {
    this.dinos.clear();
    this.model.clear();
  }

  private add(enemy: Enemy): Dino {
    const { kind } = enemy.def;
    const dino: Dino = {
      enemy,
      body: new DinoModel(kind),
      bar: new HealthBar(kind, this.facing),
      dripper: new Dripper(),
      distance: 0,
      spears: 0,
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
    body.paint(slowed);
    dripper.update(body.model, distance, slowed, this.effects);
  }
}
