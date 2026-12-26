import { isOnMap } from '../sim/combat';
import { dinoStats } from '../sim/stats';
import type { WorldView } from '../sim/worldView';
import { getElement, setText } from './dom';

/** The name and the health of a boss, for as long as it is on the map. */
export class BossBar {
  private readonly root = getElement('boss', HTMLDivElement);
  private readonly name = getElement('boss-name', HTMLSpanElement);
  private readonly health = getElement('boss-health', HTMLMeterElement);
  private readonly bar = getElement('boss-bar', HTMLDivElement);

  update(world: WorldView): void {
    const boss =
      world.status === 'wave'
        ? world.enemies.find((enemy) => enemy.def.boss && isOnMap(enemy))
        : undefined;
    if (this.root.hidden === Boolean(boss)) this.root.hidden = !boss;
    if (!boss) return;
    setText(this.name, boss.def.name);
    this.root.classList.toggle('hurries', boss.hurry !== null);
    // Rounded up, so that it is never empty while the boss lives.
    const percent = Math.ceil((100 * boss.health) / dinoStats(world, boss).health);
    if (this.health.value === percent) return;
    this.health.value = percent;
    this.bar.style.setProperty('--health', `${percent}%`);
  }
}
