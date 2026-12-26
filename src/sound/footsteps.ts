import { isOnMap } from '../sim/combat';
import type { WorldView } from '../sim/worldView';

/** Tiles from one step of the Brood Mother to the next, as she is drawn. */
export const STRIDE = 0.871;

/** Notices when a foot of a boss lands. Other dinos are too light to be heard. */
export class Footsteps {
  /** How many steps each boss had taken when last looked at. */
  private taken = new Map<number, number>();

  /** Whether one has landed since the last call, which should be in every frame. */
  heard({ enemies }: WorldView): boolean {
    let landed = false;
    const taken = new Map<number, number>();
    for (const enemy of enemies) {
      if (!enemy.def.boss || !isOnMap(enemy)) continue;
      const steps = Math.floor(enemy.distance / STRIDE);
      const before = this.taken.get(enemy.id);
      if (before !== undefined && steps > before) landed = true;
      taken.set(enemy.id, steps);
    }
    this.taken = taken;
    return landed;
  }
}
