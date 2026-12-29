import { MOST_STARS, type StarCount } from '../sim/stars';
import type { LevelDef, PlaceState, RegionDef } from '../sim/types';
import { blurAfterMouse, getElement, setIcon, setName } from './dom';
import { heightOfSign } from './signs';
import { createStar, createStars } from './stars';

/** What a place says about its level, after its name. */
const words: Readonly<Record<PlaceState, string>> = {
  won: 'won',
  next: 'play next',
  open: 'open',
  locked: 'locked',
};
const LOCK = '\u{1F512}';

interface MenuActions {
  readonly onPlay: (level: LevelDef) => void;
  readonly onWatchIntro: () => void;
  readonly onTravel: (to: RegionDef) => void;
}
/** Where things are on the page. */
interface Spots {
  readonly places: readonly { clientX: number; clientY: number }[];
  readonly back?: { clientY: number } | undefined;
  readonly on?: { clientY: number } | undefined;
  /** The width of a tile in pixels. */
  readonly tile: number;
}
/** The worlds that the road leads to, and whether this one has an intro to watch. */
export interface Neighbours {
  readonly before: RegionDef | undefined;
  readonly after: RegionDef | undefined;
  readonly hasIntro: boolean;
}

/** The names of the levels on their map, which are the buttons that start them, and the ways to other worlds. */
export class Menu {
  private readonly root = getElement('menu', HTMLElement);
  private readonly hint = getElement('place-hint', HTMLParagraphElement);
  private readonly list = getElement('places', HTMLOListElement);
  private readonly back = getElement('world-before', HTMLButtonElement);
  private readonly on = getElement('world-after', HTMLButtonElement);
  private region: RegionDef | null = null;
  private around: Neighbours = {
    before: undefined,
    after: undefined,
    hasIntro: false,
  };
  private places: readonly HTMLButtonElement[] = [];
  private states: readonly PlaceState[] = [];
  /** The stars of each level that is won, or nothing where the game shows none. */
  private stars: readonly (StarCount | null)[] = [];
  private readonly starCount = getElement('star-count', HTMLOutputElement);
  private roads: Pick<Spots, 'back' | 'on'> = {};

  private readonly watch = getElement('watch-intro', HTMLButtonElement);

  constructor(private readonly actions: MenuActions) {
    this.starCount.before(createStar(true));
    const { watch } = this;
    setIcon(watch, 'film');
    setName(watch, 'Watch the intro');
    watch.addEventListener('click', (event) => {
      blurAfterMouse(watch, event);
      actions.onWatchIntro();
    });
    this.back.addEventListener('click', () => {
      if (this.around.before) actions.onTravel(this.around.before);
    });
    this.on.addEventListener('click', () => {
      if (this.around.after) actions.onTravel(this.around.after);
    });
  }

  /** Puts up the names of a world's levels, and signs to the worlds beside it. */
  private goTo(region: RegionDef, around: Neighbours): void {
    this.around = around;
    this.watch.hidden = !around.hasIntro;
    this.back.hidden = !around.before;
    this.back.textContent = `\u2190 ${around.before?.name}`;
    this.on.textContent = `${around.after?.name} \u2192`;
    if (region === this.region) return;
    this.region = region;
    this.places = region.places.map(({ level }, i) => this.createPlace(level, i));
    this.list.replaceChildren(
      ...this.places.map((place) => {
        const item = document.createElement('li');
        item.append(place);
        return item;
      }),
    );
  }

  /** Opens the map of a world. */
  open(region: RegionDef, states: readonly PlaceState[], around: Neighbours): void {
    this.goTo(region, around);
    this.say('');
    this.show(states);
    this.root.hidden = false;
  }

  /** Shows how far the player is with each level, and after those with the way to the next world. */
  show(states: readonly PlaceState[]): void {
    this.states = states;
    for (const [i, place] of this.places.entries()) this.showState(place, i);
    const on = states[this.places.length] ?? 'locked';
    this.on.hidden = !this.around.after || on === 'locked';
    this.on.dataset.state = on;
    // It may only have come up now.
    this.placeSigns();
  }

  /** Hangs the stars of each level from its name. Those of the level `lands` land one by one. Call after `open`. */
  showStars(stars: readonly (StarCount | null)[], lands: number | null): void {
    this.stars = stars;
    for (const [i, place] of this.places.entries()) {
      place.querySelector('.stars')?.remove();
      const earned = stars[i];
      if (!earned) continue;
      const row = document.createElement('span');
      row.className = 'stars';
      row.classList.toggle('lands', i === lands);
      row.append(...createStars(earned));
      place.append(row);
    }
    const sum = stars.reduce<number>((all, each) => all + (each ?? 0), 0);
    this.starCount.textContent = `${sum} / ${stars.length * MOST_STARS}`;
    getElement('world-stars', HTMLElement).hidden = false;
    // Their names tell the stars too, and the signs make room for them.
    this.show(this.states);
  }

  /** Makes Enter start the next level, or go on to the next world. */
  focusNext(): void {
    const next = [...this.places, this.on][this.states.indexOf('next')] ?? this.places[0];
    // The page stays where it is, even if a sign is still where the last map had it.
    next?.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
  }

  /** Puts the names where the places are on the page, and the signs where the roads leave it. */
  arrange({ places, back, on, tile }: Spots): void {
    this.root.style.setProperty('--tile', `${tile}px`);
    for (const [i, { clientX, clientY }] of places.entries()) {
      const place = this.places[i];
      if (!place) continue;
      place.style.left = `${clientX}px`;
      place.style.top = `${clientY}px`;
    }
    this.roads = { back, on };
    this.placeSigns();
  }

  /** Puts the signs where the roads leave the page, or beside a name that is there already. */
  private placeSigns(): void {
    const names = this.places.map((place) => {
      const { left, right, top, bottom } = place.getBoundingClientRect();
      const stars = place.querySelector('.stars')?.getBoundingClientRect();
      return { left, right, top, bottom: Math.max(bottom, stars?.bottom ?? 0) };
    });
    for (const [sign, road] of [
      [this.back, this.roads.back],
      [this.on, this.roads.on],
    ] as const) {
      if (!road || sign.hidden) continue;
      const { left, right, height } = sign.getBoundingClientRect();
      const near = names.filter((name) => name.left <= right && name.right >= left);
      const y = heightOfSign(road.clientY, height / 2, near, this.root.clientHeight);
      sign.style.top = `${y}px`;
    }
  }

  private createPlace(level: LevelDef, i: number): HTMLButtonElement {
    const place = document.createElement('button');
    place.type = 'button';
    place.className = 'place';
    const [badge, name] = [document.createElement('b'), document.createElement('span')];
    name.textContent = level.name;
    place.append(badge, name);
    place.addEventListener('click', () => {
      if (this.states[i] !== 'locked') this.actions.onPlay(level);
      else this.say(this.whatOpens(i));
    });
    return place;
  }

  private showState(place: HTMLButtonElement, i: number): void {
    const state = this.states[i] ?? 'locked';
    const locked = state === 'locked';
    place.dataset.state = state;
    // It can still be clicked, to say how to unlock it.
    place.ariaDisabled = String(locked);
    place.tabIndex = locked ? -1 : 0;
    const earned = this.stars[i];
    const stars = earned ? `, ${earned} of ${MOST_STARS} stars` : '';
    place.ariaLabel = `${i + 1}. ${this.region?.places[i]?.level.name}, ${words[state]}${stars}`;
    if (place.firstElementChild) place.firstElementChild.textContent = locked ? LOCK : `${i + 1}`;
  }

  /** A locked level opens when the one before it is won. */
  private whatOpens(i: number): string {
    return `Win ${this.region?.places[i - 1]?.level.name} to unlock this level.`;
  }

  /** Shows a line of text at the bottom, or nothing. */
  say(text: string): void {
    this.hint.textContent = text;
    this.hint.hidden = text === '';
  }
}
