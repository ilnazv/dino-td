import { levels } from './data/levels';
import { jungle } from './data/regions';
import { levelTune, loseTune, mapTune, rideTune, winTune } from './data/tunes';
import { Controls } from './input/controls';
import { newsSince, Progress } from './progress';
import { FilmView } from './render/films/filmView';
import { Pace } from './render/films/pace';
import { Album } from './render/pictures';
import { RegionView } from './render/regionView';
import type { Renderer } from './render/renderer';
import { hasGraphicsCard } from './render/stage';
import { GameView } from './render/view';
import { obstacleAt } from './sim/obstacles';
import { GameSession } from './sim/session';
import type { LevelDef, PlaceState, RegionDef, TowerDef, Vec2 } from './sim/types';
import { newlyTaught, withLocks } from './sim/unlocks';
import { isFree, offersWave, towerAt } from './sim/world';
import { EffectPlayer } from './sound/effectPlayer';
import { IntroPlayer } from './sound/introPlayer';
import { moodOf } from './sound/mood';
import { Music } from './sound/music';
import { Output } from './sound/output';
import { loopsOf } from './sound/spraying';
import { Volume } from './sound/volume';
import { getElement } from './ui/dom';
import { Hud } from './ui/hud';
import { IntroScreen } from './ui/introScreen';
import { type Cover, Loading, nextFrame } from './ui/loading';
import { Menu } from './ui/menu';
import { NewStart } from './ui/newStart';
import { SoundControl } from './ui/soundControl';

/** Camera speed in world units per second. */
const PAN_SPEED = 9;
/** Longest frame to catch up on, so returning to a hidden tab does not fast-forward the game. */
const MAX_FRAME_SECONDS = 0.25;

const host = getElement('game', HTMLElement);
// Developers can ask for a flat drawing of the rules. The built game leaves it out.
const View: new (host: HTMLElement, level: LevelDef) => Renderer =
  import.meta.env.DEV && new URLSearchParams(location.search).get('renderer') === '2d'
    ? (await import('./render2d/view')).FlatView
    : GameView;
/** A level that players cannot reach yet, if a developer asks for one. The built game leaves it out. */
const asked = import.meta.env.DEV && new URLSearchParams(location.search).get('level');
const trial = asked
  ? (await import('./data/river')).riverLevels.find(({ id }) => id === asked)
  : undefined;
const progress = new Progress(() => localStorage);
/** Players cannot go to the river yet. Developers add it with `/?world=river`. The built game leaves it out. */
const askedWorld = import.meta.env.DEV && new URLSearchParams(location.search).get('world');
const worlds: readonly [RegionDef, ...RegionDef[]] =
  askedWorld === 'river' ? [jungle, (await import('./data/river')).greatRiver] : [jungle];
/** The world on the map: at first the last one that the road leads to. */
let world: RegionDef = worlds.findLast((one) => progress.isOpen(worlds, one)) ?? jungle;
const volume = new Volume(() => localStorage);
const output = new Output(volume.gains);
const music = new Music([mapTune, levelTune, winTune, loseTune], output);
const effects = new EffectPlayer(output);
const soundControl = new SoundControl({
  onToggleMuted: () => {
    volume.toggleMuted();
    showVolume();
  },
  onChooseVolume: (channel, level) => {
    volume.setLevel(channel, level);
    showVolume();
  },
});
function showVolume(): void {
  output.setGains(volume.gains);
  soundControl.show(volume.levels, volume.muted);
}
showVolume();

interface Game {
  readonly level: LevelDef;
  readonly view: Renderer;
  readonly session: GameSession;
}
/** The game on screen, or null while the map of levels is open. */
let game: Game | null = null;
const album = new Album();
const loading = new Loading();
/** Whether a level is being built. */
let opening = false;
/** What the map of each world showed when it was last open in this visit. */
const seen = new Map<RegionDef, readonly PlaceState[]>();
let selected: Vec2 | null = null;
let picked: TowerDef | null = null;
/** How many times faster than normal the game runs. The player's choice, so new games keep it. */
let speed = 1;

function letGo(): void {
  selected = null;
  picked = null;
}

/** The level with the branches of upgrades locked that the player has not won yet. */
const withPlayersLocks = (level: LevelDef) =>
  // Those who come to another world have won every level of this one.
  levels.includes(level)
    ? withLocks(levels, level, (one) => progress.isUnlocked(levels, one))
    : level;

/** Leaves the map of levels or the intro for a new game. Building the level takes a moment, which a cover hides. */
async function play(level: LevelDef, cover: Cover = loading): Promise<void> {
  if (opening) return;
  opening = true;
  music.play(levelTune);
  await cover.show(level.name);
  menu.close();
  const session = new GameSession(withPlayersLocks(level), Date.now());
  game = { level, session, view: new View(host, level) };
  document.documentElement.dataset.theme = level.theme;
  hud.showLevel(level, album.picturesOf(session.world));
  hud.visible = true;
  soundControl.placeIn(getElement('game-actions', HTMLElement));
  opening = false;
  await cover.hide();
}

/** The intro, while it is open. */
interface Intro {
  readonly film: FilmView;
  /** Whether it greets a new player. Then it waits for Play and leads to the first level, and otherwise back to the map. */
  readonly greets: boolean;
  /** Null until it plays. */
  pace: Pace | null;
}
let intro: Intro | null = null;
/** Made when the intro is first opened, as most players never hear it. */
let introPlayer: IntroPlayer | null = null;
/** Milliseconds that the film waits for its sound at most. */
const LONGEST_WAIT = 8000;

async function openIntro(greets: boolean): Promise<void> {
  if (opening) return;
  opening = true;
  introPlayer ??= new IntroPlayer(rideTune, output);
  music.play(null);
  document.documentElement.dataset.theme = jungle.theme;
  await loading.show('Dino TD');
  menu.close();
  const film = new FilmView(introScreen.open(), levels[0]);
  film.wait(0);
  soundControl.placeIn(getElement('intro-actions', HTMLElement));
  intro = { film, greets, pace: null };
  opening = false;
  if (greets) introScreen.offer();
  else startIntro();
  await loading.hide();
}

/** Lets the film roll, with its sound from the start. */
async function startIntro(): Promise<void> {
  const started = intro;
  if (!started) return;
  introScreen.roll();
  if (started.greets) progress.greeted();
  await Promise.race([
    introPlayer?.ready,
    new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT)),
  ]);
  started.pace ??= new Pace();
}

/** Goes on to what comes after the film, also when it is skipped or too slow. */
function endIntro(): void {
  if (!intro || opening) return;
  if (!intro.greets) openMenu();
  else {
    introPlayer?.stop();
    play(levels[0], intro.film.over ? lastPicture : curtain);
  }
}

function leaveIntro(): void {
  introPlayer?.stop();
  introScreen.close();
  intro?.film.dispose();
  intro = null;
}

/** The film ends on the picture with which its level starts, so that picture is the cover. */
const lastPicture: Cover = {
  show: async () => {
    introScreen.clear();
    await nextFrame();
    await nextFrame();
  },
  hide: async () => {
    await nextFrame();
    await nextFrame();
    leaveIntro();
  },
};

/** Any other picture of the film makes way for the usual cover. */
const curtain: Cover = {
  show: async (level) => {
    await loading.show(level);
    leaveIntro();
  },
  hide: () => loading.hide(),
};

const introScreen = new IntroScreen({
  onPlay: startIntro,
  onSkip: endIntro,
  onMap: () => {
    progress.greeted();
    openMenu();
  },
});

const prepared = new Set<RegionDef>();
/** Takes the pictures for all levels of a world while the player looks at its map. */
async function preparePictures(region: RegionDef): Promise<void> {
  if (prepared.has(region)) return;
  prepared.add(region);
  for (const { level } of region.places) await album.prepare(new GameSession(level, 0).world);
}

function restart(): void {
  if (!game) return;
  letGo();
  // Winning may have unlocked something.
  game.session.restart(Date.now(), withPlayersLocks(game.level));
  music.play(levelTune);
  game.view.reset();
}

/** Adds what a win has just unlocked to its message. A level that was won before unlocks nothing. */
function showUnlocked({ level, session }: Game): void {
  const taught = newlyTaught(levels, session.world.level, withPlayersLocks(level));
  // Its dinos may not come to the level that was won.
  if (taught) hud.showUnlocked(taught, album.picturesOf(new GameSession(taught, 0).world));
  else hud.showUnlocked(null);
}

function leaveGame(): void {
  letGo();
  effects.setLoops(new Map());
  game?.view.dispose();
  game = null;
}

function openMenu(): void {
  leaveIntro();
  leaveGame();
  hud.visible = false;
  music.play(mapTune);
  soundControl.placeIn(getElement('map-actions', HTMLElement));
  document.documentElement.dataset.theme = world.theme;
  const states = progress.statesOf(worlds, world);
  const before = seen.get(world);
  const news = before && newsSince(before, states);
  preparePictures(world);
  seen.set(world, states);
  const i = worlds.indexOf(world);
  const around = { before: worlds[i - 1], after: worlds[i + 1] };
  if (!news) {
    menu.open(world, states, around);
    menu.focusNext();
    regionView.show(world, states);
    return;
  }
  // The new place keeps its lock until its clouds part.
  const still = states.map((state, i) => (i === news.opens ? 'locked' : state));
  menu.open(world, still, around);
  regionView.unlock(world, states, news, () => {
    menu.show(states);
    menu.focusNext();
    if (states.slice(0, world.places.length).every((state) => state === 'won'))
      menu.say('You won every level on this map!');
  });
}

/** Goes along the road to the map of another world. Painting it takes a moment the first time, which a cover hides. */
async function travel(to: RegionDef): Promise<void> {
  if (opening) return;
  opening = true;
  await loading.show(to.name);
  world = to;
  openMenu();
  opening = false;
  await loading.hide();
}

// The keyboard also reaches these while the map of levels is open.
const onStartWave = () => {
  if (!game) return;
  const { world } = game.session;
  if (offersWave(world) && world.startWait === 0) game.session.apply({ type: 'startWave' });
};
const onTogglePause = () => {
  game?.session.apply({ type: 'togglePause' });
};
/** Nothing but the pause menu reacts while the game is paused. */
const isPaused = () => game?.session.world.paused ?? false;
/** Picks a tower to place, or puts it back if it was already picked. */
const onPickTower = (index: number) => {
  if (isPaused()) return;
  const tower = game?.level.towers[index];
  const status = game?.session.world.status;
  if (!tower || status === 'won' || status === 'lost') return;
  picked = picked === tower ? null : tower;
  selected = null;
};
/** The tower that is selected, if one still stands there. */
const selectedTower = () => game && selected && towerAt(game.session.world, selected);
/** Builds the tower with this place in the level's list on the selected tile. */
const onBuildTower = (index: number) => {
  const tower = game?.level.towers[index];
  if (game && tower && selected) build(game.session, tower, selected);
};
/** Whether the towers are shown around the selected tile. */
const isChoosingTower = () =>
  game !== null && selected !== null && isFree(game.session.world, selected);
const hud = new Hud({
  onBuildTower,
  onStartWave,
  onTogglePause,
  onChooseSpeed: (chosen) => {
    speed = chosen;
  },
  onUpgradeTower: (to) => {
    const tower = selectedTower();
    if (tower) game?.session.apply({ type: 'upgradeTower', id: tower.id, to });
  },
  onSellTower: () => {
    const tower = selectedTower();
    if (tower) game?.session.apply({ type: 'sellTower', id: tower.id });
    selected = null;
  },
  onSendCrew: () => {
    const obstacle = game && selected && obstacleAt(game.session.world, selected);
    if (obstacle) game?.session.apply({ type: 'sendCrew', obstacle: obstacle.id });
  },
  onCallCrewBack: () => game?.session.apply({ type: 'callCrewBack' }),
  onRestart: restart,
  onMap: openMenu,
});
const menu = new Menu({ onPlay: play, onWatchIntro: () => openIntro(false), onTravel: travel });
const regionView = new RegionView(getElement('menu', HTMLElement), world, (layout) =>
  menu.arrange(layout),
);
/** Builds one tower and lets go of it. Where it cannot be built, it stays picked to try another tile. */
function build(session: GameSession, tower: TowerDef, tile: Vec2): void {
  const before = session.world.towers.length;
  session.apply({ type: 'buildTower', tower: tower.id, tile });
  if (session.world.towers.length > before) letGo();
}
/** Building aims at the ground; selecting also reacts to the towers standing on it. */
const tileUnder = (view: Renderer, clientX: number, clientY: number) =>
  picked ? view.tileAt(clientX, clientY) : view.towerOrTileAt(clientX, clientY);
const controls = new Controls(host, {
  onSelect: (clientX, clientY) => {
    if (!game) return;
    const tile = tileUnder(game.view, clientX, clientY);
    if (!picked) selected = tile;
    else if (tile) build(game.session, picked, tile);
  },
  onCancel: () => {
    if (isPaused()) return;
    // The first press lets go of an upgrade, the next one of the tower.
    if (!hud.towerPanel.letGo()) letGo();
  },
  onDrag: (from, to) => {
    game?.view.drag(from, to);
  },
  onZoom: (factor) => game?.view.zoomBy(factor),
  onPickTower: (index) => {
    if (isPaused()) return;
    // While a tower is selected, the numbers choose its upgrades, and while a free tile is, they build there.
    if (selectedTower()) hud.towerPanel.choose(index);
    else if (isChoosingTower()) onBuildTower(index);
    else onPickTower(index);
  },
  onStartWave,
  onTogglePause,
});

/** Players who asked for less motion, and computers that would draw it too slowly, find it on the map. */
const canGreet = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && hasGraphicsCard();
const newStart = new NewStart({
  onStartOver: () => {
    progress.startOver();
    // The map behind the question still shows the wins.
    openMenu();
    if (canGreet()) openIntro(true);
  },
  onKeep: () => progress.keep(),
});
if (trial) play(trial);
else if (progress.shouldOfferNewStart()) {
  openMenu();
  newStart.ask();
} else if (canGreet() && progress.shouldGreet()) openIntro(true);
else openMenu();

// A click or a key skips a level opening. The click still counts, so it can start that level.
getElement('menu', HTMLElement).addEventListener('pointerdown', () => regionView.skip(), true);
window.addEventListener(
  'keydown',
  (event) => {
    // A key still held from the win message does not count, and neither does one pressed in a game.
    if (game || event.repeat || !regionView.skip()) return;
    event.preventDefault();
    event.stopPropagation();
  },
  true,
);

let lastTime = performance.now();

function frame(time: number): void {
  const waited = Math.max(0, time - lastTime) / 1000;
  const elapsed = Math.min(waited, MAX_FRAME_SECONDS);
  lastTime = time;

  requestAnimationFrame(frame);
  if (intro) showIntro(intro, elapsed, waited);
  if (game) advance(game, elapsed);
  else if (!intro) regionView.move(elapsed);
}

function showIntro({ film, greets, pace }: Intro, elapsed: number, waited: number): void {
  if (!pace) {
    film.wait(elapsed);
    return;
  }
  film.move(elapsed);
  // The level is being built, or already there. Only the picture stays.
  if (opening || game) return;
  introPlayer?.follow(film.time);
  introScreen.say(film.line);
  pace.add(waited);
  // Players who asked for the film from the map see all of it, however slow it is.
  if (film.over || (greets && pace.tooSlow)) endIntro();
}

function advance(playing: Game, elapsed: number): void {
  const { level, session, view } = playing;
  const gameSeconds = elapsed * speed;
  const { status } = session.world;
  const events = session.advance(gameSeconds);
  if (session.world.status === 'won') progress.finish(level);
  effects.play(events, session.world);
  effects.setLoops(loopsOf(session.world));
  music.setMood(moodOf(session.world));
  if (session.world.status !== status) {
    showUnlocked(playing);
    if (session.world.status === 'won') music.playEnding(winTune);
    if (session.world.status === 'lost') music.playEnding(loseTune);
  }

  const { right, up } = controls.panDirection();
  if (!isPaused() && (right !== 0 || up !== 0))
    view.pan(right * PAN_SPEED * elapsed, up * PAN_SPEED * elapsed);

  const { pointer } = controls;
  const hovered = pointer ? tileUnder(view, pointer.clientX, pointer.clientY) : null;
  const offered = hud.buildPanel.shown;
  view.render(
    session.world,
    session.blend,
    gameSeconds,
    // A tower that is looked at shows on the selected tile as if it were about to be placed there.
    offered
      ? { hovered: selected, selected, picked: offered, upgrade: null }
      : { hovered, selected, picked, upgrade: hud.towerPanel.shown },
    events,
  );
  hud.update(session.world, {
    selected,
    picked,
    speed,
    hovered,
    pageAt: (spot) => view.pageAt(spot),
  });
  for (const event of events) {
    if (event.type === 'waveStarted' && event.bonus > 0) hud.waveButton.showBonus(event.bonus);
  }
}

requestAnimationFrame(frame);
