import { formsOf, pathTo } from '../sim/forms';
import { towerStats } from '../sim/stats';
import type { TowerDef } from '../sim/types';
import { lockOf } from '../sim/unlocks';
import { salePrice } from '../sim/world';
import type { TowerView, WorldView } from '../sim/worldView';
import { blurAfterMouse, getElement, setEnabled, setName, setPressed, setText } from './dom';
import { angleOf, type Fan, layFan, placeAt, placeBeside } from './fan';
import { createIcon, createPicture, type Pictures } from './icons';
import type { Place } from './place';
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
  /** Which branch it is on, counted from the left. */
  readonly branch: number;
  /** How many upgrades come before it on the way out from the tower. */
  readonly step: number;
}

/** How far the next upgrade on a branch is from the one before, in pixels. */
const STEP = 70;
/** How far the sign is from the middle of the tower, on the other side of its upgrades, and the room it needs there. */
const signAt = (inner: number) => inner - 16;
const SIGN_ROOM = 40;

/**
 * The upgrades of the selected tower, as branches that grow out of it on the map, and a sign with its name and price.
 * Pointing at an upgrade describes it, the first click holds on to it, and the second one buys it, as a branch cannot
 * be changed later.
 */
export class TowerPanel {
  private readonly root = getElement('tower-panel', HTMLDivElement);
  private readonly details = getElement('tower-details', HTMLElement);
  private readonly branchName = getElement('upgrade-branch', HTMLDivElement);
  private readonly card = new TowerCard(getElement('built-tower', HTMLDivElement));
  private readonly hint = getElement('upgrade-hint', HTMLParagraphElement);
  private readonly branches = getElement('branches', HTMLFieldSetElement);
  private readonly vines = document.querySelector('#vines') as SVGSVGElement;
  private readonly sign = getElement('tower-sign', HTMLDivElement);
  private readonly name = getElement('tower-name', HTMLSpanElement);
  private readonly sell = getElement('sell', HTMLButtonElement);
  private readonly salePrice = document.createElement('span');
  private nodes: readonly Node[] = [];
  /** The id and definition of the tower that the branches were made for. */
  private tower: Pick<TowerView, 'id' | 'def'> | null = null;
  private held: TowerDef | null = null;
  private fan: Fan | null = null;
  /** What the branches were last laid out for. */
  private layout = '';

  private pictures: Pictures = { towers: new Map(), dinos: new Map() };

  constructor(private readonly handlers: TowerPanelHandlers) {
    this.sell.append(createIcon('money'), this.salePrice);
    this.sell.addEventListener('click', handlers.onSellTower);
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
    const node = this.nodes.find(({ branch, step }) => branch === index && step === 0);
    if (node) this.click(node.def);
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
      this.layout = '';
      this.branches.replaceChildren();
      if (tower) this.build(world, tower);
      if (tower && hadFocus) (this.nodes[0]?.button ?? this.sell).focus();
    }
    if (!tower) return;
    const price = salePrice(world.level, tower);
    setText(this.salePrice, `+${price}`);
    setName(this.sell, `Sell for ${price}${tower.fullRefund > 0 ? ', all you paid' : ''}`);
    for (const { def, button, step } of this.nodes) {
      button.classList.toggle(
        'poor',
        step === 0 && !lockOf(world.level, def) && missing(world, { ...tower, def }) > 0,
      );
      setPressed(button, def === this.held);
    }
  }

  /**
   * Puts the branches around the tower. `foot` is where it stands on the page, and `corner` the same for the tile to
   * the right of it, which tells how large the map is drawn.
   */
  place(foot: Place, corner: Place): void {
    const tile = corner.clientX - foot.clientX;
    const steps = Math.max(0, ...this.nodes.map(({ step }) => step + 1));
    const count = new Set(this.nodes.map(({ branch }) => branch)).size;
    const middle = { clientX: foot.clientX, clientY: foot.clientY - tile * 0.3 };
    this.fan = layFan(middle, tile, {
      count,
      beyond: Math.max(0, steps - 1) * STEP,
      back: (inner) => signAt(inner) + SIGN_ROOM,
    });
    const { x, y, inner, down } = this.fan;
    this.root.style.left = `${x}px`;
    this.root.style.top = `${y}px`;

    const layout = `${inner.toFixed(1)} ${down}`;
    if (layout === this.layout) return;
    this.layout = layout;
    const side = down ? 1 : -1;
    for (const { button, branch, step } of this.nodes)
      placeAt(button, angleOf(branch, count), inner + step * STEP, down);
    this.sign.style.top = `${-signAt(inner) * side}px`;
    this.drawVines(
      this.nodes
        .filter(({ step, branch }) => !this.nodes.some((n) => n.branch === branch && n.step > step))
        .map(({ branch, step }) => {
          const distance = inner + step * STEP;
          const at = (share: number, aside: number) => {
            const angle = angleOf(branch, count);
            const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
            const along = share * distance;
            return `${along * sin + aside * cos} ${(along * cos - aside * sin) * side}`;
          };
          return `M${at(0.2, 0)}C${at(0.45, 16)} ${at(0.7, -16)} ${at(1, 0)}`;
        }),
    );
  }

  /** Describes the upgrade that is looked at compared with what comes before it, or else the tower if it is pointed at. */
  describe(world: WorldView, tower: TowerView, pointedAt: boolean): void {
    const { shown } = this;
    const visible = shown !== null || pointedAt;
    if (this.details.hidden === visible) this.details.hidden = !visible;
    if (!visible) return;
    const [, start] = pathTo(world.level.towers, shown ?? tower.def);
    setText(this.branchName, start?.branch?.name ?? '');
    if (shown) this.card.show(world, { def: shown, tile: tower.tile }, comesBefore(world, shown));
    else this.card.show(world, tower);
    setText(this.hint, hintFor(world, tower, shown, shown !== null && shown === this.held));

    const button = this.nodes.find(({ def }) => def === shown)?.button;
    if (this.fan) placeBeside(this.details, this.fan, button);
  }

  private click(def: TowerDef): void {
    // The rules refuse what cannot be bought.
    if (this.held === def) this.handlers.onUpgradeTower(def.id);
    else this.held = def;
  }

  /** Makes a branch for each upgrade that can come next. Branches that start with a locked one or that the tower did not take are not shown. */
  private build(world: WorldView, { def, tile }: TowerView): void {
    setText(this.name, def.name);
    this.nodes = shownUpgrades(world, def).flatMap((next, branch) =>
      formsOf(next).map((each, step) => ({
        def: each,
        button: this.createButton(world, { def: each, tile }, branch, step),
        branch,
        step,
      })),
    );
    this.branches.replaceChildren(...this.nodes.map(({ button }) => button));
  }

  private createButton(
    world: WorldView,
    { def, tile }: Pick<TowerView, 'def' | 'tile'>,
    branch: number,
    step: number,
  ): HTMLButtonElement {
    const { cost } = towerStats(world, { def, tile });
    const lock = lockOf(world.level, def);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'medallion';
    button.classList.toggle('later', step > 0);
    button.classList.toggle('locked', lock !== undefined);
    const price = document.createElement('span');
    price.className = 'tag';
    button.append(createPicture(this.pictures.towers.get(def.id), def.name), price);
    if (lock) price.append(createIcon('lock'));
    else price.append(createIcon('money'), String(cost));
    if (lock) button.ariaLabel = `${def.name}, locked. Win ${lock.opensWith} to unlock it`;
    else if (step === 0) button.ariaLabel = `Upgrade to ${def.name} for ${cost}`;
    else button.ariaLabel = `${def.name} for ${cost}, later`;
    if (step === 0) {
      const key = document.createElement('kbd');
      key.textContent = String(branch + 1);
      button.append(key);
    }
    button.addEventListener('click', (event) => {
      this.click(def);
      blurAfterMouse(button, event);
    });
    return button;
  }

  /** Each vine is drawn twice, as a dark edge and the green on it. */
  private drawVines(paths: readonly string[]): void {
    this.vines.replaceChildren(
      ...paths.flatMap((path) =>
        [0, 1].map(() => {
          const vine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          vine.setAttribute('d', path);
          vine.setAttribute('pathLength', '1');
          return vine;
        }),
      ),
    );
  }
}

function comesBefore(world: WorldView, def: TowerDef): TowerDef | undefined {
  return pathTo(world.level.towers, def).at(-2);
}

/** The upgrades that can come next, without those that a level still has to unlock. */
function openUpgrades({ level }: WorldView, { upgrades = [] }: TowerDef): readonly TowerDef[] {
  return upgrades.filter((upgrade) => !lockOf(level, upgrade));
}

/** The same, and a locked one on the branch that the tower took. */
function shownUpgrades({ level }: WorldView, { upgrades = [] }: TowerDef): readonly TowerDef[] {
  return upgrades.filter((upgrade) => !upgrade.branch || !lockOf(level, upgrade));
}

function missing(world: WorldView, upgrade: Pick<TowerView, 'def' | 'tile'>): number {
  return Math.max(0, towerStats(world, upgrade).cost - world.money);
}

/** What to know before buying `shown`, which can be an upgrade that is not for sale yet. */
function hintFor(
  world: WorldView,
  { def, tile }: TowerView,
  shown: TowerDef | null,
  isHeld: boolean,
): string {
  const next = openUpgrades(world, def);
  if (!shown) {
    if (shownUpgrades(world, def).length > 0) return 'Point at an upgrade to compare it.';
    return def.upgrades?.length ? '' : 'Fully upgraded.';
  }
  const lock = lockOf(world.level, shown);
  if (lock) return `Win ${lock.opensWith} to unlock it.`;
  if (!next.includes(shown)) return `Needs ${comesBefore(world, shown)?.name} first.`;
  const more = missing(world, { def: shown, tile });
  if (more > 0) return `Needs ${more} more money.`;
  const closes = next.length > 1 ? ' It closes the other branches.' : '';
  return `${isHeld ? 'Click again to buy.' : 'Click to choose, click again to buy.'}${closes}`;
}
