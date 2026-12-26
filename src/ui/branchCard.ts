import { formsOf, pathTo } from '../sim/forms';
import type { LevelDef } from '../sim/types';
import { taughtUpgrade } from '../sim/unlocks';
import { getElement } from './dom';
import { createPicture, type Pictures } from './icons';
import { goodAgainst } from './towerCard';

/** Introduces the branch of upgrades that a level teaches: its upgrades, and the dinos it is good against. */
export class BranchCard {
  private readonly root: HTMLElement;

  /** `intro` comes before the name of the branch. */
  constructor(
    id: string,
    private readonly intro: string,
  ) {
    this.root = getElement(id, HTMLElement);
  }

  set visible(visible: boolean) {
    // It stays hidden while there is nothing on it.
    const hidden = !visible || this.root.childElementCount === 0;
    if (this.root.hidden !== hidden) this.root.hidden = hidden;
  }

  /** Shows the branch of this level, with pictures of its towers and dinos. Empties the card without a level. */
  show(level: LevelDef | null, pictures?: Pictures): void {
    const start = level && taughtUpgrade(level);
    if (!start) {
      this.root.replaceChildren();
      return;
    }
    const title = document.createElement('strong');
    title.textContent = `${this.intro} ${start.branch?.name ?? start.name}`;
    const tower = document.createElement('p');
    tower.textContent = `Upgrades of the ${pathTo(level.towers, start)[0]?.name.toLowerCase()}`;
    const upgrades = document.createElement('div');
    upgrades.className = 'branch-upgrades';
    upgrades.append(
      ...formsOf(start).map(({ id, name }) => {
        const upgrade = document.createElement('figure');
        const caption = document.createElement('figcaption');
        caption.textContent = name;
        upgrade.append(createPicture(pictures?.towers.get(id), ''), caption);
        return upgrade;
      }),
    );
    const against = document.createElement('div');
    against.className = 'good-against';
    const label = document.createElement('span');
    label.textContent = 'Good against';
    const dinos = goodAgainst(level, start);
    against.append(
      label,
      ...dinos.map(({ id, name }) => createPicture(pictures?.dinos.get(id), name)),
    );
    this.root.replaceChildren(title, tower, upgrades, against);
  }
}
