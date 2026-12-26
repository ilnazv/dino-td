import { formsOf, pathTo } from '../sim/forms';
import { towerStats } from '../sim/stats';
import type { LockDef, TowerDef } from '../sim/types';
import { lockOf } from '../sim/unlocks';
import { canUpgrade, salePrice } from '../sim/world';
import type { TowerView, WorldView } from '../sim/worldView';
import { blurAfterMouse, getElement, setEnabled, setName, setPressed, setText } from './dom';
import { createIcon, createPicture, type Pictures } from './icons';
import { TowerCard } from './towerCard';

export interface TowerPanelHandlers {
  /** Turns the selected tower into its upgrade with this id. */
  onUpgradeTower(to: string): void;
  /** Sells the selected tower. */
  onSellTower(): void;
}

interface Node {
  readonly def: TowerDef;
  readonly button: HTMLButtonElement;
}

/**
 * The selected tower with the tree of its upgrades. Pointing at an upgrade describes it, the first click holds on to
 * it, and the second one buys it, as a branch cannot be changed later.
 */
export class TowerPanel {
  private readonly root = getElement('tower-panel', HTMLDivElement);
  private readonly details = getElement('tower-details', HTMLElement);
  private readonly cardRoot = getElement('built-tower', HTMLDivElement);
  private readonly card = new TowerCard(this.cardRoot);
  private readonly hint = getElement('upgrade-hint', HTMLParagraphElement);
  private readonly buy = getElement('buy-upgrade', HTMLButtonElement);
  private readonly now = getElement('tree-tower', HTMLDivElement);
  private readonly branches = getElement('branches', HTMLFieldSetElement);
  private readonly sell = getElement('sell', HTMLButtonElement);
  private readonly salePrice = document.createElement('span');
  private nodes: readonly Node[] = [];
  /** The id and definition of the tower that the tree was made for. */
  private tower: Pick<TowerView, 'id' | 'def'> | null = null;
  private held: TowerDef | null = null;

  private pictures: Pictures = { towers: new Map(), dinos: new Map() };

  constructor(private readonly handlers: TowerPanelHandlers) {
    this.sell.append(createIcon('money'), this.salePrice);
    this.sell.addEventListener('click', handlers.onSellTower);
    this.buy.addEventListener('click', () => {
      if (this.held) this.handlers.onUpgradeTower(this.held.id);
    });
  }

  showPictures(pictures: Pictures): void {
    this.pictures = pictures;
    this.card.dinoPictures = pictures.dinos;
  }

  /** The upgrade that is pointed at or has the keyboard, or else the held one. */
  get shown(): TowerDef | null {
    const pointedAt = this.nodes.find(({ button }) => button.matches(':hover, :focus-visible'));
    return pointedAt?.def ?? this.held;
  }

  /** Lets go of the held upgrade. Returns whether there was one. */
  letGo(): boolean {
    const had = this.held !== null;
    this.held = null;
    return had;
  }

  /** Chooses one of the next upgrades, as a click on it does. */
  choose(index: number): void {
    const def = this.tower?.def.upgrades?.[index];
    if (def) this.click(def);
  }

  update(world: WorldView, tower: TowerView | null, over: boolean): void {
    if (this.root.hidden === Boolean(tower)) this.root.hidden = !tower;
    // Also disabled while hidden, so that it gives up focus.
    setEnabled(this.sell, tower !== null && !over);
    if (tower?.id !== this.tower?.id || tower?.def !== this.tower?.def) {
      // Whoever plays with the keyboard goes on from the next upgrade.
      const hadFocus = this.branches.contains(document.activeElement);
      this.tower = tower && { id: tower.id, def: tower.def };
      this.held = null;
      this.nodes = [];
      if (tower) {
        this.build(world, tower.def);
        this.keepHeight(world, tower);
      }
      const next = this.nodes.find(({ def }) => tower?.def.upgrades?.includes(def));
      if (tower && hadFocus) (next?.button ?? this.sell).focus();
    }
    if (!tower) return;
    const price = salePrice(world.level, tower);
    setText(this.salePrice, `+${price}`);
    setName(this.sell, `Sell for ${price}${tower.fullRefund > 0 ? ', all you paid' : ''}`);
    for (const { def, button } of this.nodes) {
      const next = tower.def.upgrades?.includes(def) ?? false;
      const isLocked = lockOf(world.level, def) !== undefined;
      button.classList.toggle('poor', next && !isLocked && missing(world, def) > 0);
      setPressed(button, def === this.held);
    }
    this.describe(world, tower);
  }

  private click(def: TowerDef): void {
    // The rules refuse what cannot be bought.
    if (this.held === def) this.handlers.onUpgradeTower(def.id);
    else this.held = def;
  }

  private build(world: WorldView, def: TowerDef): void {
    const path = pathTo(world.level.towers, def);
    const [first = def] = path;
    const name = document.createElement('strong');
    name.textContent = def.name;
    this.now.replaceChildren(createPicture(this.pictures.towers.get(def.id), ''), name);
    this.branches.replaceChildren(
      ...(first.upgrades ?? []).map((start) => {
        const branch = document.createElement('div');
        branch.className = 'branch';
        const isOther = path.length > 1 && !path.includes(start);
        branch.classList.toggle('closed', isOther);
        const steps = document.createElement('div');
        steps.className = 'steps';
        steps.append(...formsOf(start).map((each) => this.createNode(world, each, path, isOther)));
        const lock = lockOf(world.level, start);
        if (lock) {
          branch.classList.add('locked');
          const note = document.createElement('div');
          note.className = 'lock';
          note.append(createIcon('locked'), `Win ${lock.opensWith}`);
          steps.append(note);
        }
        const title = document.createElement('div');
        title.className = 'branch-name';
        title.textContent = start.branch?.name ?? start.name;
        branch.append(title, steps);
        return branch;
      }),
    );
  }

  private createNode(
    world: WorldView,
    def: TowerDef,
    path: readonly TowerDef[],
    isClosed: boolean,
  ): HTMLButtonElement {
    const { cost } = towerStats(world, { def });
    const button = document.createElement('button');
    button.type = 'button';
    const price = document.createElement('span');
    price.className = 'price';
    button.append(createPicture(this.pictures.towers.get(def.id), def.name), price);
    const key = path.at(-1)?.upgrades?.indexOf(def) ?? -1;
    const lock = lockFor(world, def);
    if (lock) {
      // The note about the lock goes over this empty line.
      price.textContent = '\u00a0';
      button.ariaLabel = `${def.name}, locked, win ${lock.opensWith} first`;
    } else if (path.includes(def)) {
      button.classList.add('owned');
      price.textContent = '✓';
      button.ariaLabel = `${def.name}, bought`;
    } else {
      price.append(createIcon('money'), String(cost));
      if (key >= 0) {
        const label = document.createElement('kbd');
        label.textContent = String(key + 1);
        button.append(label);
        button.ariaLabel = `Upgrade to ${def.name} for ${cost}`;
      } else {
        button.classList.add('later');
        button.ariaLabel = `${def.name} for ${cost}, ${isClosed ? 'on a closed branch' : 'later'}`;
      }
    }
    button.addEventListener('click', (event) => {
      this.click(def);
      blurAfterMouse(button, event);
    });
    this.nodes = [...this.nodes, { def, button }];
    return button;
  }

  /** Makes the card as high as its longest text, so that it does not jump while the player compares upgrades. */
  private keepHeight(world: WorldView, tower: TowerView): void {
    this.cardRoot.style.minHeight = '';
    const heights = [null, ...this.nodes.map(({ def }) => def)].map((shown) => {
      this.showCard(world, tower, shown);
      return this.cardRoot.getBoundingClientRect().height;
    });
    this.cardRoot.style.minHeight = `${Math.max(...heights)}px`;
  }

  /** Compares an upgrade with what comes before it, or describes the tower if none is looked at. */
  private showCard(world: WorldView, tower: TowerView, shown: TowerDef | null): void {
    if (shown) this.card.show(world, { def: shown }, comesBefore(world, shown));
    else this.card.show(world, tower);
  }

  private describe(world: WorldView, tower: TowerView): void {
    const { shown } = this;
    this.showCard(world, tower, shown);
    const canBuy = shown !== null && shown === this.held && canUpgrade(world, tower, shown.id);
    if (this.buy.hidden === canBuy) this.buy.hidden = !canBuy;
    if (shown) setText(this.buy, `Upgrade for ${towerStats(world, { def: shown }).cost}`);
    setText(this.hint, canBuy ? '' : hintFor(world, tower, shown));
    // Over the upgrade it is about, but inside the window.
    const button = this.nodes.find(({ def }) => def === shown)?.button;
    const middle = button
      ? button.getBoundingClientRect().left + button.offsetWidth / 2 - this.root.offsetLeft
      : 0;
    const most = this.root.offsetWidth - this.details.offsetWidth;
    const left = `${Math.round(Math.max(0, Math.min(middle - this.details.offsetWidth / 2, most)))}px`;
    if (this.details.style.marginLeft !== left) this.details.style.marginLeft = left;
  }
}

function comesBefore(world: WorldView, def: TowerDef): TowerDef | undefined {
  return pathTo(world.level.towers, def).at(-2);
}

/** What keeps the branch of this upgrade locked, if anything does. */
function lockFor(world: WorldView, def: TowerDef): LockDef | undefined {
  const [, start] = pathTo(world.level.towers, def);
  return start && lockOf(world.level, start);
}

function missing(world: WorldView, def: TowerDef): number {
  return Math.max(0, towerStats(world, { def }).cost - world.money);
}

/** What to know before buying `shown`, which can be an upgrade that is not for sale yet or no longer. */
function hintFor(world: WorldView, { def }: TowerView, shown: TowerDef | null): string {
  const path = pathTo(world.level.towers, def);
  if (!shown) {
    if (def.upgrades?.length) return 'Point at an upgrade to compare it.';
    return path.length > 1 ? 'Fully upgraded.' : '';
  }
  if (path.includes(shown)) return 'You have this.';
  const lock = lockFor(world, shown);
  if (lock) return `Win ${lock.opensWith} to unlock this branch.`;
  if (!def.upgrades?.includes(shown)) {
    const start = pathTo(world.level.towers, shown)[1];
    return path.length > 1 && start !== path[1]
      ? 'This tower took another branch.'
      : `Needs ${comesBefore(world, shown)?.name} first.`;
  }
  const more = missing(world, shown);
  if (more > 0) return `Needs ${more} more money.`;
  const closes = (def.upgrades?.length ?? 0) > 1 ? ' It closes the other branches.' : '';
  return `Click to choose, click again to buy.${closes}`;
}
