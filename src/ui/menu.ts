import type { LevelDef, PlaceState, RegionDef } from '../sim/types';
import { blurAfterMouse, getElement, setIcon, setName } from './dom';

/** What a place says about its level, after its name. */
const words: Readonly<Record<PlaceState, string>> = {
  won: 'won',
  next: 'play next',
  open: 'open',
  locked: 'locked',
};
const LOCK = '\u{1F512}';

/** The names of the levels on their map, which are the buttons that start them. */
export class Menu {
  private readonly root = getElement('menu', HTMLElement);
  private readonly hint = getElement('place-hint', HTMLParagraphElement);
  private readonly places: readonly HTMLButtonElement[];
  private states: readonly PlaceState[] = [];

  constructor(
    private readonly region: RegionDef,
    private readonly onPlay: (level: LevelDef) => void,
    onWatchIntro: () => void,
  ) {
    const watch = getElement('watch-intro', HTMLButtonElement);
    setIcon(watch, 'film');
    setName(watch, 'Watch the intro');
    watch.addEventListener('click', (event) => {
      blurAfterMouse(watch, event);
      onWatchIntro();
    });
    this.places = region.places.map(({ level }, i) => this.createPlace(level, i));
    getElement('places', HTMLOListElement).append(
      ...this.places.map((place) => {
        const item = document.createElement('li');
        item.append(place);
        return item;
      }),
    );
  }

  /** Opens the map. */
  open(states: readonly PlaceState[]): void {
    this.say('');
    this.show(states);
    this.root.hidden = false;
  }

  /** Shows how far the player is with each level. */
  show(states: readonly PlaceState[]): void {
    this.states = states;
    for (const [i, place] of this.places.entries()) this.showState(place, i);
  }

  /** Makes Enter start the next level. */
  focusNext(): void {
    const next = this.places[this.states.indexOf('next')] ?? this.places[0];
    next?.focus();
  }

  close(): void {
    this.root.hidden = true;
  }

  /** Puts the names where the places are on the page. `tile` is the width of a tile in pixels. */
  arrange(spots: readonly { clientX: number; clientY: number }[], tile: number): void {
    this.root.style.setProperty('--tile', `${tile}px`);
    for (const [i, { clientX, clientY }] of spots.entries()) {
      const place = this.places[i];
      if (!place) continue;
      place.style.left = `${clientX}px`;
      place.style.top = `${clientY}px`;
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
      if (this.states[i] !== 'locked') this.onPlay(level);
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
    place.ariaLabel = `${i + 1}. ${this.region.places[i]?.level.name}, ${words[state]}`;
    if (place.firstElementChild) place.firstElementChild.textContent = locked ? LOCK : `${i + 1}`;
  }

  /** A locked level opens when the one before it is won. */
  private whatOpens(i: number): string {
    return `Win ${this.region.places[i - 1]?.level.name} to unlock this level.`;
  }

  /** Shows a line of text at the bottom, or nothing. */
  say(text: string): void {
    this.hint.textContent = text;
    this.hint.hidden = text === '';
  }
}
