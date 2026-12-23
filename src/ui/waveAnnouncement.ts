import { comingWave } from '../sim/comingWave';
import { dinoStats } from '../sim/stats';
import type { WorldView } from '../sim/worldView';
import { getElement } from './dom';

/** Announces the next wave: how many dinos of each kind it brings, and their numbers in this game. */
export class WaveAnnouncement {
  private readonly root = getElement('announcement', HTMLElement);
  private readonly number = getElement('announcement-wave', HTMLOutputElement);
  private readonly rows = getElement('announcement-dinos', HTMLTableSectionElement);
  /** What is on the page, to change it only when it would look different. */
  private shown = '';

  update(world: WorldView): void {
    const wave = comingWave(world);
    if (this.root.hidden !== !wave) this.root.hidden = !wave;
    if (!wave) return;

    const number = world.wave + 1;
    const rows = wave.map(({ def, count }) => {
      const { health, speed, armor, reward, livesLost } = dinoStats(world, { def });
      return [`${count} × ${def.name}`, health, `${speed} tiles/s`, armor, livesLost, reward];
    });
    const content = JSON.stringify([number, rows]);
    if (content === this.shown) return;
    this.shown = content;
    this.number.textContent = String(number);
    this.rows.replaceChildren(...rows.map(createRow));
  }
}

function createRow([dino, ...numbers]: readonly (string | number)[]): HTMLTableRowElement {
  const row = document.createElement('tr');
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = String(dino);
  row.append(heading);
  for (const number of numbers) row.insertCell().textContent = String(number);
  return row;
}
