import { isInAir } from '../sim/air';
import { isOnMap } from '../sim/combat';
import type { WorldView } from '../sim/worldView';

/** Tiles from one step of a boss to the next, as they are drawn. */
export const STRIDE = 0.871;
/** For those that walk another way. */
const strides: Readonly<Record<string, number>> = { thunderfoot: 0.403, nightwing: 0.432 };

export const strideOf = (id: string): number => strides[id] ?? STRIDE;

/** Notices when a foot of a boss lands. Other dinos are too light to be heard. */
export class Footsteps {
  /** How many steps each boss had taken when last looked at. */
  private taken = new Map<number, number>();

  /** Whether one has landed since the last call, which should be in every frame. */
  heard(world: WorldView): boolean {
    let landed = false;
    const taken = new Map<number, number>();
    for (const enemy of world.enemies) {
      if (!enemy.def.boss || !isOnMap(enemy) || isInAir(world, enemy)) continue;
      const steps = Math.floor(enemy.distance / strideOf(enemy.def.id));
      const before = this.taken.get(enemy.id);
      if (before !== undefined && steps > before) landed = true;
      taken.set(enemy.id, steps);
    }
    this.taken = taken;
    return landed;
  }
}
