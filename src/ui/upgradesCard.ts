import { pathTo } from '../sim/forms';
import type { LevelDef, TowerDef } from '../sim/types';
import { taughtUpgrades } from '../sim/unlocks';
import { getElement } from './dom';
import { createPicture, type Pictures } from './icons';
import { goodAgainst } from './towerCard';

/** Introduces the upgrades that a level teaches: what each one is an upgrade of, and the dinos it is good against. */
export class UpgradesCard {
  private readonly root: HTMLElement;

  /** `intro` comes before the names of the upgrades. */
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

  /** Shows the upgrades of this level, with pictures of its towers and dinos. Empties the card without a level. */
  show(level: LevelDef | null, pictures?: Pictures): void {
    const taught = level ? taughtUpgrades(level) : [];
    if (!level || taught.length === 0) {
      this.root.replaceChildren();
      return;
    }
    const title = document.createElement('strong');
    title.textContent = `${this.intro} ${taught.map(({ name }) => name).join(' and ')}`;
    const upgrades = document.createElement('div');
    upgrades.className = 'taught-upgrades';
    upgrades.append(...taught.map((upgrade) => createUpgrade(level, upgrade, pictures)));
    this.root.replaceChildren(title, upgrades);
  }
}

function createUpgrade(level: LevelDef, def: TowerDef, pictures?: Pictures): HTMLElement {
  const upgrade = document.createElement('figure');
  const caption = document.createElement('figcaption');
  const name = document.createElement('span');
  name.className = 'upgrade-name';
  name.textContent = def.name;
  const before = document.createElement('span');
  before.textContent = `Upgrade of the ${pathTo(level.towers, def).at(-2)?.name}`;
  const against = document.createElement('div');
  against.className = 'good-against';
  const label = document.createElement('span');
  label.textContent = 'Good against';
  const dinos = goodAgainst(level, def).map(({ id, name }) =>
    createPicture(pictures?.dinos.get(id), name),
  );
  against.append(label, ...dinos);
  caption.append(name, before, against);
  upgrade.append(createPicture(pictures?.towers.get(def.id), ''), caption);
  return upgrade;
}
