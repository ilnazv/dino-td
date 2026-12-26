import { comingWave } from '../sim/comingWave';
import { dinoStats } from '../sim/stats';
import type { WorldView } from '../sim/worldView';
import { getElement } from './dom';
import { createIcon, createPicture, type Icon } from './icons';

/** What the numbers of each dino are, in order. */
const COLUMNS: readonly (readonly [Icon, string])[] = [
  ['health', 'Health'],
  ['speed', 'Speed in tiles per second'],
  ['armor', 'Armor: taken off every hit'],
  ['livesLost', 'Lives lost if it gets through'],
  ['money', 'Reward for defeating it'],
];

/** Announces the next wave: how many dinos of each kind it brings, and their numbers in this game. */
export class WaveAnnouncement {
  private readonly root = getElement('announcement', HTMLElement);
  private readonly number = getElement('announcement-wave', HTMLOutputElement);
  private readonly rows = getElement('announcement-dinos', HTMLTableSectionElement);
  private readonly reward = getElement('announcement-reward', HTMLParagraphElement);
  private readonly rewardMoney = getElement('announcement-money', HTMLOutputElement);
  /** Addresses of pictures of the level's dinos, by id. */
  dinoPictures: ReadonlyMap<string, string> = new Map();
  /** What is on the page, to change it only when it would look different. */
  private shown = '';

  constructor() {
    const dino = document.createElement('td');
    const columns = COLUMNS.map(([icon, meaning]) => {
      const heading = document.createElement('th');
      heading.scope = 'col';
      heading.ariaLabel = meaning;
      heading.dataset.tip = meaning;
      heading.append(createIcon(icon));
      return heading;
    });
    this.reward.prepend('Reward for the wave: ', createIcon('money'));
    getElement('announcement-columns', HTMLTableRowElement).append(dino, ...columns);
  }

  update(world: WorldView): void {
    const wave = comingWave(world);
    if (this.root.hidden !== !wave) this.root.hidden = !wave;
    if (!wave) return;

    const number = world.wave + 1;
    const rows = wave.map(({ def, count }) => {
      const { health, speed, armor, reward, livesLost, boss } = dinoStats(world, { def });
      const picture = this.dinoPictures.get(def.id);
      const about = def.description ? `${def.name}: ${def.description}` : def.name;
      return {
        name: def.name,
        about,
        boss: boss ? (def.description ?? '') : null,
        picture,
        count,
        numbers: [health, speed, armor, livesLost, reward],
      };
    });
    const reward = world.level.waveRewards[world.wave] ?? 0;
    const content = JSON.stringify([number, rows, reward]);
    if (content === this.shown) return;
    this.shown = content;
    this.number.textContent = String(number);
    // The last wave pays nothing, as there is nothing left to buy.
    this.reward.hidden = reward === 0;
    this.rewardMoney.textContent = String(reward);
    this.rows.replaceChildren(...rows.flatMap(createRows));
  }
}

interface Row {
  readonly name: string;
  /** What makes it a boss, or null if it is not one. */
  readonly boss: string | null;
  /** Its name, and what only it does. */
  readonly about: string;
  readonly picture: string | undefined;
  readonly count: number;
  readonly numbers: readonly number[];
}

/** A boss is introduced on a line of its own, as it changes how to play the wave. */
function createRows({ name, boss, about, picture, count, numbers }: Row): HTMLTableRowElement[] {
  const row = document.createElement('tr');
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.dataset.tip = about;
  heading.append(createPicture(picture, about), ` × ${count}`);
  row.append(heading);
  for (const number of numbers) row.insertCell().textContent = String(number);
  if (boss === null) return [row];
  const intro = document.createElement('tr');
  intro.className = 'boss';
  const cell = intro.insertCell();
  cell.colSpan = numbers.length + 1;
  const title = document.createElement('strong');
  title.className = 'boss-title';
  title.textContent = `Boss: ${name}`;
  cell.append(title, boss);
  return [intro, row];
}
