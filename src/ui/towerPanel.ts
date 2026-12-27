import { formsOf, pathTo } from '../sim/forms';
import { towerStats } from '../sim/stats';
import type { LockDef, TowerDef } from '../sim/types';
import { lockOf } from '../sim/unlocks';
import { salePrice } from '../sim/world';
import type { TowerView, WorldView } from '../sim/worldView';
import { blurAfterMouse, getElement, setEnabled, setName, setPressed, setText } from './dom';
import { createIcon, createPicture, type Pictures } from './icons';
import { clamp, type Place } from './place';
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

/** The angle between two branches, in radians. */
const SPREAD = 1.1;
/** How far the first upgrades are from the middle of the tower, and how far the next ones are from those, in pixels. */
const RADIUS = 92;
const STEP = 70;
/** Room that a medallion with its price takes around its middle. */
const ROOM = 40;
/** Room between the description and the edge of the window or the branches. */
const GAP = 8;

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
  private readonly topBar = getElement('stats', HTMLDivElement);
  private readonly salePrice = document.createElement('span');
  private nodes: readonly Node[] = [];
  /** The id and definition of the tower that the branches were made for. */
  private tower: Pick<TowerView, 'id' | 'def'> | null = null;
  private held: TowerDef | null = null;
  /** The middle of the tower on the page, and how far its branches reach to the sides. */
  private middle = { x: 0, y: 0, reach: 0, top: 0 };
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
      this.layout = '';
      this.branches.replaceChildren();
      if (tower) this.build(world, tower.def);
      if (tower && hadFocus) (this.nodes[0]?.button ?? this.sell).focus();
    }
    if (!tower) return;
    const price = salePrice(world.level, tower);
    setText(this.salePrice, `+${price}`);
    setName(this.sell, `Sell for ${price}${tower.fullRefund > 0 ? ', all you paid' : ''}`);
    for (const { def, button, step } of this.nodes) {
      const isLocked = lockFor(world, def) !== undefined;
      button.classList.toggle('poor', step === 0 && !isLocked && missing(world, def) > 0);
      setPressed(button, def === this.held);
    }
  }

  /**
   * Puts the branches around the tower. `foot` is where it stands on the page, and `corner` the same for the tile to
   * the right of it, which tells how large the map is drawn.
   */
  place(foot: Place, corner: Place): void {
    const tile = corner.clientX - foot.clientX;
    // Closer to the camera, the tower needs more room.
    const inner = Math.max(RADIUS, tile * 0.75);
    const steps = Math.max(0, ...this.nodes.map(({ step }) => step + 1));
    const count = new Set(this.nodes.map(({ branch }) => branch)).size;
    const out = steps > 0 ? inner + (steps - 1) * STEP : 0;
    const angle = (branch: number) => (branch - (count - 1) / 2) * SPREAD;
    const reach = Math.max(inner, Math.sin(angle(count - 1)) * out) + ROOM;
    const signAt = inner - 16;

    const top = this.topBar.getBoundingClientRect().bottom;
    const bottom = window.innerHeight;
    const middle = foot.clientY - tile * 0.3;
    // The branches grow down where there is no room above.
    const down = middle - out - ROOM < top && middle + out + ROOM < bottom;
    const above = (down ? signAt : out) + ROOM;
    const below = (down ? out : signAt) + ROOM;
    // Stays in reach when the tower is near the edge of the window or out of sight.
    const x = clamp(foot.clientX, reach, window.innerWidth - reach);
    const y = clamp(middle, top + above, bottom - below);
    this.middle = { x, y, reach, top: y - above };
    this.root.style.left = `${x}px`;
    this.root.style.top = `${y}px`;

    const layout = `${inner.toFixed(1)} ${down}`;
    if (layout === this.layout) return;
    this.layout = layout;
    const side = down ? 1 : -1;
    for (const { button, branch, step } of this.nodes) {
      const distance = inner + step * STEP;
      button.style.left = `${Math.sin(angle(branch)) * distance}px`;
      button.style.top = `${Math.cos(angle(branch)) * distance * side}px`;
    }
    this.sign.style.top = `${-signAt * side}px`;
    this.drawVines(
      this.nodes
        .filter(({ step, branch }) => !this.nodes.some((n) => n.branch === branch && n.step > step))
        .map(({ branch, step }) => {
          const distance = inner + step * STEP;
          const at = (share: number, aside: number) => {
            const [sin, cos] = [Math.sin(angle(branch)), Math.cos(angle(branch))];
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
    if (shown) this.card.show(world, { def: shown }, comesBefore(world, shown));
    else this.card.show(world, tower);
    setText(this.hint, hintFor(world, tower, shown, shown !== null && shown === this.held));

    // Next to the branches, on the side of the upgrade it is about, or on the other one if it does not fit there.
    const { offsetWidth, offsetHeight } = this.details;
    const { x, y, reach, top } = this.middle;
    const most = window.innerWidth - offsetWidth - GAP;
    const [left, right] = [x - reach - GAP - offsetWidth, x + reach + GAP];
    const node = this.nodes.find(({ def }) => def === shown);
    const isLeft = node !== undefined && Number.parseFloat(node.button.style.left) < -1;
    const toLeft = isLeft ? left >= GAP : right > most;
    const beside = clamp(toLeft ? left : right, GAP, most);
    const lowest = window.innerHeight - offsetHeight - GAP;
    const highest = this.topBar.getBoundingClientRect().bottom + GAP;
    this.details.style.left = `${Math.round(beside - x)}px`;
    this.details.style.top = `${Math.round(clamp(top, highest, Math.max(highest, lowest)) - y)}px`;
  }

  private click(def: TowerDef): void {
    // The rules refuse what cannot be bought.
    if (this.held === def) this.handlers.onUpgradeTower(def.id);
    else this.held = def;
  }

  /** Makes a branch for each upgrade that can come next. Branches that the tower did not take are gone. */
  private build(world: WorldView, def: TowerDef): void {
    setText(this.name, def.name);
    this.nodes = (def.upgrades ?? []).flatMap((next, branch) =>
      formsOf(next).map((each, step) => ({
        def: each,
        button: this.createButton(world, each, branch, step),
        branch,
        step,
      })),
    );
    this.branches.replaceChildren(...this.nodes.map(({ button }) => button));
  }

  private createButton(
    world: WorldView,
    def: TowerDef,
    branch: number,
    step: number,
  ): HTMLButtonElement {
    const { cost } = towerStats(world, { def });
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'medallion';
    button.classList.toggle('later', step > 0);
    const price = document.createElement('span');
    price.className = 'tag';
    button.append(createPicture(this.pictures.towers.get(def.id), def.name), price);
    const lock = lockFor(world, def);
    if (lock) {
      button.classList.add('locked');
      price.append(createIcon('locked'), step === 0 ? `Win ${lock.opensWith}` : '');
      button.ariaLabel = `${def.name}, locked, win ${lock.opensWith} first`;
    } else {
      price.append(createIcon('money'), String(cost));
      button.ariaLabel =
        step === 0 ? `Upgrade to ${def.name} for ${cost}` : `${def.name} for ${cost}, later`;
    }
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

/** What keeps the branch of this upgrade locked, if anything does. */
function lockFor(world: WorldView, def: TowerDef): LockDef | undefined {
  const [, start] = pathTo(world.level.towers, def);
  return start && lockOf(world.level, start);
}

function missing(world: WorldView, def: TowerDef): number {
  return Math.max(0, towerStats(world, { def }).cost - world.money);
}

/** What to know before buying `shown`, which can be an upgrade that is not for sale yet. */
function hintFor(
  world: WorldView,
  { def }: TowerView,
  shown: TowerDef | null,
  isHeld: boolean,
): string {
  if (!shown) {
    if (def.upgrades?.length) return 'Point at an upgrade to compare it.';
    return pathTo(world.level.towers, def).length > 1 ? 'Fully upgraded.' : '';
  }
  const lock = lockFor(world, shown);
  if (lock) return `Win ${lock.opensWith} to unlock this branch.`;
  if (!def.upgrades?.includes(shown)) return `Needs ${comesBefore(world, shown)?.name} first.`;
  const more = missing(world, shown);
  if (more > 0) return `Needs ${more} more money.`;
  const closes = def.upgrades.length > 1 ? ' It closes the other branches.' : '';
  return `${isHeld ? 'Click again to buy.' : 'Click to choose, click again to buy.'}${closes}`;
}
