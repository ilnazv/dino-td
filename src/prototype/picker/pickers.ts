import type { Pictures } from '../../render/pictures';
import { createIcon } from '../../ui/icons';
import {
  after,
  type Build,
  goodAgainst,
  labels,
  nameOf,
  numbersOf,
  type Offer,
  offersFor,
  specialsOf,
} from './facts';

export type Kind = 'panel' | 'ring' | 'tree';
/** The tower the picker is about, and what can be paid. */
export interface Subject {
  readonly id: number;
  readonly build: Build;
  readonly money: number;
  readonly sale: number;
  /** Its middle on the page, and how wide a tile is there. */
  readonly at: { readonly x: number; readonly y: number };
  readonly tile: number;
}
interface Actions {
  buy(offer: Offer): void;
  sell(): void;
}

export function element(tag: string, className = '', ...inside: (Node | string)[]): HTMLElement {
  const one = document.createElement(tag);
  one.className = className;
  one.append(...inside);
  return one;
}
function button(className: string, ...inside: (Node | string)[]): HTMLButtonElement {
  const one = element('button', className, ...inside) as HTMLButtonElement;
  one.type = 'button';
  return one;
}
const price = (cost: number) => element('span', 'price', createIcon('money'), String(cost));
const pips = (level: number) => {
  const row = element(
    'span',
    'pips',
    ...[1, 2, 3].map((n) => element('i', n <= level ? 'on' : '')),
  );
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `Level ${level} of 3`);
  return row;
};
const same = (a: Offer | null, b: Offer | null) => a?.level === b?.level;

/**
 * Shows the upgrades of the selected tower. Pointing at one describes it, the first click holds on to it,
 * and the second click buys it, since a branch cannot be changed later.
 */
export class Picker {
  private readonly box = element('div', 'picker');
  private readonly card = element('section', 'panel upgrade-card');
  private kind: Kind = 'panel';
  private subject: Subject | null = null;
  private pointed: Offer | null = null;
  private held: Offer | null = null;
  private built = '';
  private described = '';
  private items: { offer: Offer; button: HTMLButtonElement }[] = [];

  constructor(
    host: HTMLElement,
    private readonly pictures: { upgrades: ReadonlyMap<string, string>; game: Pictures },
    private readonly actions: Actions,
  ) {
    this.card.setAttribute('aria-live', 'polite');
    host.append(this.box, this.card);
  }

  set look(kind: Kind) {
    this.kind = kind;
    this.built = '';
  }

  /** The upgrade that is being looked at, whose reach shows on the map. */
  get shown(): Offer | null {
    return this.subject && (this.pointed ?? this.held);
  }

  /** Lets go of the held upgrade. Returns whether there was one. */
  letGo(): boolean {
    const had = this.held !== null;
    this.held = null;
    return had;
  }

  /** Chooses by number, as the keyboard does. */
  choose(index: number): void {
    const offer = this.subject && offersFor(this.subject.build)[index];
    if (offer) this.click(offer);
  }

  update(subject: Subject | null): void {
    if (subject?.id !== this.subject?.id) this.held = this.pointed = null;
    this.subject = subject;
    this.box.hidden = !subject;
    if (!subject) {
      this.card.hidden = true;
      this.built = '';
      return;
    }
    const { id, build, money } = subject;
    const state = `${this.kind} ${id} ${nameOf(build)}`;
    if (state !== this.built) {
      this.built = state;
      this.held = this.pointed = null;
      this.rebuild(subject);
    }
    const next = offersFor(build);
    for (const { offer, button: item } of this.items) {
      const open = next.some((each) => same(each, offer));
      item.classList.toggle('poor', open && offer.level.cost > money);
      item.classList.toggle('shown', same(this.shown, offer));
      item.setAttribute('aria-pressed', String(same(this.held, offer)));
    }
    this.describe(subject);
    this.place(subject);
  }

  private click(offer: Offer): void {
    const { subject } = this;
    if (!subject) return;
    const open = offersFor(subject.build).some((each) => same(each, offer));
    if (open && same(this.held, offer)) this.buy(offer);
    else this.held = offer;
  }

  private buy(offer: Offer): void {
    if (this.subject && this.subject.money >= offer.level.cost) this.actions.buy(offer);
  }

  private picture(build: Build): HTMLElement {
    const name = nameOf(build);
    const image = document.createElement('img');
    image.className = 'picture';
    image.alt = '';
    image.src =
      (build.level === 1
        ? this.pictures.game.towers.get(build.tower.def.id)
        : this.pictures.upgrades.get(name)) ?? '';
    return image;
  }

  /** Small pictures of the dinos that a branch is good against. */
  private against(offer: Offer): HTMLElement {
    const dinos = (goodAgainst[offer.branch.id] ?? []).map((id) => {
      const image = document.createElement('img');
      image.src = this.pictures.game.dinos.get(id) ?? '';
      image.alt = id;
      return image;
    });
    return element('span', 'against', ...dinos);
  }

  private item(offer: Offer, className: string, ...inside: (Node | string)[]): HTMLButtonElement {
    const one = button(`upgrade ${className}`, ...inside);
    one.setAttribute('aria-label', `${offer.level.name}, ${offer.level.cost} money`);
    one.addEventListener('pointerenter', () => {
      this.pointed = offer;
    });
    one.addEventListener('pointerleave', () => {
      this.pointed = null;
    });
    one.addEventListener('click', (event) => {
      this.click(offer);
      // Gives Enter and Space back to the game.
      if (event.detail > 0) one.blur();
    });
    this.items.push({ offer, button: one });
    return one;
  }

  private sellButton(): HTMLButtonElement {
    const sell = button('sell', createIcon('money'), `+${this.subject?.sale ?? 0}`);
    sell.setAttribute('aria-label', `Sell for ${this.subject?.sale}`);
    sell.dataset.tip = 'Sell this tower';
    sell.addEventListener('click', () => this.actions.sell());
    return sell;
  }

  private rebuild({ build }: Subject): void {
    this.items = [];
    this.described = '';
    this.box.className = `picker ${this.kind}`;
    this.card.className = `panel upgrade-card for-${this.kind}`;
    const offers = offersFor(build);
    const key = (i: number) => element('kbd', '', String(i + 1));
    const full = element('p', 'full', 'Fully upgraded');
    if (this.kind === 'ring') {
      const spots = offers.length === 3 ? [-150, -90, -30] : [-90];
      const items = offers.map((offer, i) => {
        const one = this.item(
          offer,
          'round',
          this.picture(after(build, offer)),
          price(offer.level.cost),
          key(i),
        );
        one.style.setProperty('--angle', `${spots[i]}deg`);
        return one;
      });
      const sell = this.sellButton();
      sell.classList.add('round');
      sell.style.setProperty('--angle', '90deg');
      this.box.replaceChildren(...items, sell);
      return;
    }
    const head = element(
      'div',
      'now',
      this.picture(build),
      element('div', '', element('strong', '', nameOf(build)), pips(build.level)),
      this.sellButton(),
    );
    if (this.kind === 'panel') {
      const rows = offers.map((offer, i) =>
        this.item(
          offer,
          'row',
          key(i),
          this.picture(after(build, offer)),
          element('span', 'names', element('b', '', offer.level.name), this.against(offer)),
          price(offer.level.cost),
        ),
      );
      const title = element('h3', '', offers.length > 1 ? 'Choose one path' : 'Next upgrade');
      this.box.replaceChildren(
        element('div', 'panel', head, ...(rows.length ? [title, ...rows] : [full])),
      );
      return;
    }
    const lanes = build.tower.branches.map((branch, i) => {
      const steps = ([0, 1] as const).map((step) => {
        const offer: Offer = { branch, step, level: branch.levels[step] };
        const owned = build.branch === branch && build.level >= step + 2;
        const open = offers.findIndex((each) => same(each, offer));
        const one = this.item(
          offer,
          `node ${owned ? 'owned' : open < 0 ? 'later' : 'open'}`,
          this.picture(after(build, offer)),
          owned ? element('span', 'price', '✓') : price(offer.level.cost),
          ...(open < 0 ? [] : [key(open)]),
        );
        return one;
      });
      const lane = element(
        'div',
        'lane',
        element(
          'span',
          'lane-name',
          branch.name,
          this.against({ branch, step: 0, level: branch.levels[0] }),
        ),
        element(
          'div',
          'steps',
          steps[0] as HTMLElement,
          element('i', 'arrow'),
          steps[1] as HTMLElement,
        ),
      );
      if (build.branch && build.branch !== branch) lane.classList.add('closed');
      lane.style.order = String(i);
      return lane;
    });
    this.box.replaceChildren(element('div', 'panel tree-row', head, ...lanes));
  }

  /** Fills the card with the upgrade that is looked at. Otherwise it describes the tower as it is. */
  private describe(subject: Subject): void {
    const { build, money } = subject;
    const offer = this.shown;
    this.card.hidden = false;
    const missing = offer ? Math.max(0, offer.level.cost - money) : 0;
    const held = same(this.held, offer) && offer !== null;
    const state = `${offer?.level.name} ${held} ${missing}`;
    if (state === this.described) return;
    this.described = state;
    if (!offer) {
      this.card.replaceChildren(
        element('header', '', element('strong', '', nameOf(build)), pips(build.level)),
        this.table(build, build),
        element(
          'p',
          'hint',
          build.level === 3 ? 'Fully upgraded' : 'Point at an upgrade to compare it.',
        ),
      );
      return;
    }
    const then = after(build, offer);
    const closed = build.branch && build.branch !== offer.branch;
    const owned = build.branch === offer.branch && build.level >= then.level;
    // A second step is compared with the first one, as nobody can skip that.
    const before: Build =
      offer.step === 1 ? { ...then, level: 2 } : { ...build, branch: null, level: 1 };
    const parts: (Node | string)[] = [
      element('header', '', element('strong', '', offer.level.name), pips(then.level)),
      element('p', '', offer.level.text),
      this.table(before, then),
    ];
    // The list and the tree already show this next to the name.
    if (this.kind === 'ring')
      parts.push(element('p', 'good', element('span', '', 'Good against'), this.against(offer)));
    const last = offer.branch.levels[1];
    if (offer.step === 0 && !owned && !closed)
      parts.push(
        element('p', 'hint', `Later: ${last.name} for ${last.cost}. Closes the other paths.`),
      );
    if (owned) parts.push(element('p', 'hint', 'You have this.'));
    else if (closed) parts.push(element('p', 'hint', 'This tower took another path.'));
    else if (offer.step === 1 && build.level === 1)
      parts.push(element('p', 'hint', `Needs ${offer.branch.levels[0].name} first.`));
    else {
      const label = missing
        ? `Needs ${missing} more`
        : held
          ? `Upgrade for ${offer.level.cost}`
          : 'Click to choose';
      const buy = button('buy', label);
      buy.disabled = missing > 0 || !held;
      buy.addEventListener('click', () => this.buy(offer));
      parts.push(buy);
    }
    this.card.replaceChildren(...parts);
  }

  /** The numbers of a tower before and after. What gets better is green, what gets worse is red. */
  private table(before: Build, now: Build): HTMLElement {
    const [old, next] = [numbersOf(before), numbersOf(now)];
    const list = element('dl', 'numbers');
    for (const [id, label, unit] of labels) {
      const [a, b] = [old[id], next[id]];
      if (b === undefined || (id === 'throwers' && b === 1)) continue;
      const value = element('dd');
      if (a === b) value.append(`${b}${unit}`);
      else {
        if (a !== undefined) value.append(`${a}${unit} → `);
        value.append(element('b', b > (a ?? 0) ? 'better' : 'worse', `${b}${unit}`));
      }
      if (a !== b) value.classList.add('changed');
      list.append(element('dt', '', label), value);
    }
    const known = specialsOf(before);
    const box = element('div', '', list);
    for (const special of specialsOf(now))
      box.append(
        element('p', known.includes(special) ? 'special' : 'special better', `★ ${special}`),
      );
    return box;
  }

  private place({ at, tile }: Subject): void {
    const { box, card } = this;
    card.style.cssText = '';
    const gap = 12;
    const clamp = (value: number, size: number, whole: number) =>
      Math.max(gap, Math.min(value, whole - size - gap));
    if (this.kind === 'ring') {
      const reach = Math.max(106, tile * 1.5);
      // The ring stays whole inside the window, even for a tower at its edge.
      const x = clamp(at.x - reach - 36, 2 * reach + 72, innerWidth) + reach + 36;
      const y = clamp(at.y - reach - 36, 2 * reach + 72, innerHeight) + reach + 36;
      box.style.cssText = `left:${x}px;top:${y}px;--reach:${reach}px`;
      const { offsetWidth: w, offsetHeight: h } = card;
      const right = x + reach + 48;
      const left = right + w + gap < innerWidth ? right : x - reach - 48 - w;
      card.style.left = `${clamp(left, w, innerWidth)}px`;
      card.style.top = `${clamp(y - h / 2, h, innerHeight)}px`;
      return;
    }
    box.style.cssText = '';
    const around = (box.firstElementChild ?? box).getBoundingClientRect();
    const item = this.items.find(({ offer }) => same(offer, this.shown))?.button;
    const spot = item?.getBoundingClientRect() ?? around;
    const { offsetWidth: w, offsetHeight: h } = card;
    if (this.kind === 'panel') {
      // Under the list if there is room, as beside it the card can hide the tower itself.
      const bar = document.getElementById('tower-bar')?.getBoundingClientRect().top ?? innerHeight;
      const under = around.bottom + 8 + h <= bar - 4;
      const beside = around.right + 8 + w + gap < innerWidth;
      if (under || !beside) {
        card.style.left = `${around.left}px`;
        card.style.width = `${around.width}px`;
        card.style.top = `${around.bottom + 8}px`;
      } else {
        card.style.left = `${around.right + 8}px`;
        card.style.top = `${clamp(spot.top - 20, h, innerHeight)}px`;
      }
    } else {
      const left = item ? spot.left + spot.width / 2 - w / 2 : around.left;
      card.style.left = `${clamp(left, w, innerWidth)}px`;
      card.style.top = `${Math.max(gap, around.top - h - 8)}px`;
    }
  }
}
