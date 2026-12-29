import { levels } from '../../src/data/levels';
import { jungle } from '../../src/data/regions';
import { newsSince } from '../../src/progress';
import { Album } from '../../src/render/pictures';
import { RegionView } from '../../src/render/regionView';
import { GameView } from '../../src/render/view';
import { GameSession } from '../../src/sim/session';
import type { LevelDef, PlaceState } from '../../src/sim/types';
import { getElement } from '../../src/ui/dom';
import { Loading } from '../../src/ui/loading';
import { Menu } from '../../src/ui/menu';
import { UpgradesCard } from '../../src/ui/upgradesCard';
import { star, stars } from './starShape';

/**
 * Throwaway: options for showing stars on the map and in the win message, on the game's own map and levels.
 * Nothing is played: a click on a level wins it with the chosen stars.
 */
const MAPS = { a: 'Hanging stars', b: 'Stars in the world', c: 'Medal signs' };
const WINS = { 1: 'Big three', 2: 'Lives trail', 3: 'Hanging sign' };
/** Lives left out of 20 in the example for each number of stars. */
const LIVES: Readonly<Record<number, number>> = { 1: 4, 2: 14, 3: 20 };
const ALL = 20;

/** Stars earned so far, and null for levels that are not won. */
const earned: (number | null)[] = [3, 2, 3, 1, 2, 3, 1, null, null, null];
let winWith = 3;
let showing: { level: LevelDef; view: GameView; session: GameSession } | null = null;
let busy = false;
let clock = 0;

const states = (): PlaceState[] => {
  const next = earned.indexOf(null);
  return earned.map((one, i) => (one !== null ? 'won' : i === next ? 'next' : 'locked'));
};
const around = { before: undefined, after: undefined, hasIntro: false };
const win = getElement('win', HTMLElement);
const album = new Album();
const loading = new Loading();
const unlocked = new UpgradesCard('unlocked', 'Unlocked:');
const menu = new Menu({
  onPlay: (level) => finish(level),
  onWatchIntro: () => {},
  onTravel: () => {},
});
const region = new RegionView(getElement('menu', HTMLElement), jungle, (layout) =>
  menu.arrange(layout),
);

/** Puts the stars on the signs. Those of `lands` land one by one. */
function decorate(lands?: number): void {
  for (const [i, place] of [...document.querySelectorAll<HTMLElement>('.place')].entries()) {
    place.querySelector('.stars')?.remove();
    const count = earned[i] ?? null;
    if (count === null) delete place.dataset.stars;
    else {
      place.dataset.stars = String(count);
      const row = document.createElement('span');
      row.className = 'stars';
      row.classList.toggle('lands', i === lands);
      row.innerHTML = stars(count);
      place.append(row);
      place.ariaLabel += `, ${count} of 3 stars`;
    }
    place.classList.toggle('lands', i === lands);
  }
  const sum = earned.reduce<number>((all, one) => all + (one ?? 0), 0);
  getElement('total', HTMLElement).innerHTML =
    `${star(true)}<span>${sum} / ${levels.length * 3}</span>`;
  region.award(document.body.dataset.map === 'b' ? earned : [], lands);
}

function openMap(before?: readonly PlaceState[], lands?: number): void {
  const now = states();
  const news = before && newsSince(before, now);
  if (!news) {
    menu.open(jungle, now, around);
    region.show(jungle, now);
    decorate(lands);
    return;
  }
  menu.open(
    jungle,
    now.map((state, i) => (i === news.opens ? 'locked' : state)),
    around,
  );
  region.unlock(jungle, now, news, () => {
    menu.show(now);
    decorate();
  });
  decorate(lands);
}

/** Opens the level behind the win message. */
async function finish(level: LevelDef): Promise<void> {
  if (busy) return;
  busy = true;
  if (showing?.level !== level) {
    await loading.show(level.name);
    showing?.view.dispose();
    menu.close();
    const session = new GameSession(level, 1);
    showing = { level, session, view: new GameView(getElement('game', HTMLElement), level) };
    // The first picture shows once the level is there.
    showing.view.render(session.world, 0, 0, NOTHING, []);
    await loading.hide();
  }
  announce(level);
  busy = false;
}
const NOTHING = { hovered: null, selected: null, picked: null, upgrade: null };

function announce(level: LevelDef): void {
  const i = levels.indexOf(level);
  const best = earned[i] ?? null;
  const lives = LIVES[winWith] ?? ALL;
  getElement('win-title', HTMLElement).textContent = `You held the ${level.name.toLowerCase()}!`;
  getElement('win-stars', HTMLElement).innerHTML = stars(winWith);
  getElement('win-stars', HTMLElement).ariaLabel = `${winWith} of 3 stars`;
  getElement('win-lives', HTMLElement).innerHTML = `
    <div class="track"><i style="--to:${(lives / ALL) * 100}%"></i></div>
    ${[
      [0, 1, 'Win'],
      [50, 2, '10 lives'],
      [100, 3, 'All 20'],
    ]
      .map(
        ([at, n, text]) =>
          `<span class="goal" style="left:${at}%; --n:${n}">${star(winWith >= Number(n))}<small>${text}</small></span>`,
      )
      .join('')}`;
  const lost = ALL - lives;
  const reason =
    winWith === 3
      ? 'No life lost.'
      : `${lost} lives lost. ${winWith === 2 ? 'Lose none for 3 stars.' : 'Keep 10 or more for 2 stars.'}`;
  getElement('win-reason', HTMLElement).textContent =
    best !== null && best > winWith ? `${reason} Your best is still ${best} stars.` : reason;
  const next = best === null ? levels[i + 1] : undefined;
  unlocked.show(next ?? null, next && album.picturesOf(new GameSession(next, 0).world));
  unlocked.visible = true;
  win.hidden = true;
  // Starts the animations again.
  void win.offsetWidth;
  win.hidden = false;
}

getElement('win-continue', HTMLButtonElement).addEventListener('click', () => {
  if (!showing) return;
  const i = levels.indexOf(showing.level);
  const before = states();
  const better = winWith > (earned[i] ?? 0);
  earned[i] = Math.max(winWith, earned[i] ?? 0);
  win.hidden = true;
  showing.view.dispose();
  showing = null;
  openMap(before, better ? i : undefined);
});
getElement('win-again', HTMLButtonElement).addEventListener('click', () => {
  if (showing) announce(showing.level);
});
getElement('show', HTMLButtonElement).addEventListener('click', () => {
  const next = levels[earned.indexOf(null)] ?? levels[0];
  finish(showing?.level ?? next);
});

function choices(
  id: string,
  options: Readonly<Record<string, string>>,
  chosen: string,
  onChoose: (key: string) => void,
): void {
  const root = getElement(id, HTMLElement);
  for (const [key, name] of Object.entries(options)) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="${id}" id="${id}-${key}" value="${key}" /><span>${name}</span>`;
    const input = label.querySelector('input');
    if (input) input.checked = key === chosen;
    input?.addEventListener('change', () => onChoose(key));
    root.append(label);
  }
}
choices(
  'map-options',
  Object.fromEntries(Object.entries(MAPS).map(([k, v]) => [k, `${k.toUpperCase()}. ${v}`])),
  'a',
  (key) => {
    document.body.dataset.map = key;
    decorate();
  },
);
choices(
  'win-options',
  Object.fromEntries(Object.entries(WINS).map(([k, v]) => [k, `${k}. ${v}`])),
  '1',
  (key) => {
    document.body.dataset.win = key;
    if (showing) announce(showing.level);
  },
);
choices('star-options', { 1: '1 star', 2: '2 stars', 3: '3 stars' }, '3', (key) => {
  winWith = Number(key);
  if (showing) announce(showing.level);
});

// What is shown ends where the options begin, on however many lines they are.
const options = getElement('options', HTMLElement);
new ResizeObserver(() => {
  document.body.style.setProperty('--bar', `${options.offsetHeight}px`);
}).observe(options);

document.documentElement.dataset.theme = jungle.theme;
openMap();
loading.hide();

let last = performance.now();
function frame(time: number): void {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.25, Math.max(0, time - last) / 1000);
  last = time;
  clock += elapsed;
  if (showing) showing.view.render(showing.session.world, 0, elapsed, NOTHING, []);
  else region.move(elapsed);
}
requestAnimationFrame(frame);
