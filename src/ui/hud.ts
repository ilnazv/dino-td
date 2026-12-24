import { obstacleAt } from '../sim/obstacles';
import { towerStats } from '../sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../sim/types';
import { salePrice, towerAt } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { getElement } from './dom';
import { createIcon, createPicture, type Icon, type Pictures } from './icons';
import { WaveAnnouncement } from './waveAnnouncement';

/** How many times faster than normal the player can let the game run. */
const SPEEDS = [1, 2, 3];

export interface HudHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
  /** `speed` is how many times faster than normal the game should run. */
  onChooseSpeed(speed: number): void;
  /** Sells the selected tower. */
  onSellTower(): void;
  onRestart(): void;
  /** Goes on to the level after this one. */
  onNextLevel(): void;
  onMainMenu(): void;
}

/** The HTML overlay that shows game status. */
export class Hud {
  private readonly root = getElement('hud', HTMLDivElement);
  private readonly lives = getElement('lives', HTMLOutputElement);
  private readonly money = getElement('money', HTMLOutputElement);
  private readonly wave = getElement('wave', HTMLOutputElement);
  private readonly selected = getElement('selected', HTMLOutputElement);
  private readonly startWave = getElement('start-wave', HTMLButtonElement);
  private readonly pause = getElement('pause', HTMLButtonElement);
  private readonly speedButtons = new Map<number, HTMLButtonElement>();
  private readonly towerPanel = getElement('tower-panel', HTMLDivElement);
  private readonly towerName = getElement('tower-name', HTMLOutputElement);
  private readonly towerRange = getElement('tower-range', HTMLOutputElement);
  private readonly sell = getElement('sell', HTMLButtonElement);
  private readonly salePrice = document.createElement('span');
  private readonly obstaclePanel = getElement('obstacle-panel', HTMLDivElement);
  private readonly obstacleName = getElement('obstacle-name', HTMLOutputElement);
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly nextLevel = getElement('next-level', HTMLButtonElement);
  private readonly announcement = new WaveAnnouncement();
  private readonly towerBar = getElement('towers', HTMLDivElement);
  private readonly towerButtons = new Map<
    TowerDef,
    { readonly button: HTMLButtonElement; readonly price: HTMLElement; readonly label: string }
  >();

  /** Whether a level comes after this one. If so, winning offers to go on to it. */
  hasNextLevel = false;

  constructor(private readonly handlers: HudHandlers) {
    this.startWave.addEventListener('click', handlers.onStartWave);
    this.pause.addEventListener('click', handlers.onTogglePause);
    for (const speed of SPEEDS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `x${speed}`;
      button.addEventListener('click', (event) => {
        handlers.onChooseSpeed(speed);
        blurAfterMouse(button, event);
      });
      this.speedButtons.set(speed, button);
    }
    getElement('speeds', HTMLFieldSetElement).append(...this.speedButtons.values());
    this.sell.addEventListener('click', handlers.onSellTower);
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);
    this.nextLevel.addEventListener('click', handlers.onNextLevel);
    this.sell.append(createIcon('money'), this.salePrice);
    setIcon(this.startWave, 'nextWave');
    setName(this.startWave, 'Start wave', 'Enter');
    const restartLevel = getElement('restart-level', HTMLButtonElement);
    setIcon(restartLevel, 'restart');
    setName(restartLevel, 'Restart');
    restartLevel.addEventListener('click', (event) => {
      handlers.onRestart();
      blurAfterMouse(restartLevel, event);
    });
    const mainMenu = getElement('main-menu', HTMLButtonElement);
    setIcon(mainMenu, 'home');
    setName(mainMenu, 'Main menu');
    mainMenu.addEventListener('click', handlers.onMainMenu);
  }

  set visible(visible: boolean) {
    this.root.hidden = !visible;
  }

  /** Offers the towers of this level instead of any before. */
  showLevel({ towers }: LevelDef, pictures: Pictures): void {
    this.announcement.dinoPictures = pictures.dinos;
    this.towerBar.replaceChildren();
    this.towerButtons.clear();
    towers.forEach((tower, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', (event) => {
        this.handlers.onPickTower(index);
        blurAfterMouse(button, event);
      });
      const key = document.createElement('kbd');
      key.textContent = String(index + 1);
      const price = document.createElement('span');
      price.className = 'price';
      button.append(key, createPicture(pictures.towers.get(tower.id), tower.name), price);
      this.towerBar.append(button);
      this.towerButtons.set(tower, { button, price, label: `${index + 1}: ${tower.name}` });
    });
  }

  update(world: WorldView, selected: Vec2 | null, picked: TowerDef | null, speed: number): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    setIcon(this.pause, world.paused ? 'resume' : 'pause');
    setName(this.pause, world.paused ? 'Resume' : 'Pause', 'Space');
    setEnabled(this.startWave, world.status === 'ready');
    setEnabled(this.pause, world.status === 'wave');

    for (const [each, button] of this.speedButtons) setPressed(button, each === speed);

    const over = world.status === 'won' || world.status === 'lost';
    for (const [tower, { button, price, label }] of this.towerButtons) {
      // The price is the one in this game.
      const { cost } = towerStats(world, { def: tower });
      setText(price, String(cost));
      setName(button, `${label} (${cost})`);
      setEnabled(button, !over);
      setPressed(button, tower === picked);
    }
    this.announcement.update(world);
    this.updateTowerPanel(world, selected, over);
    const obstacle = selected && obstacleAt(world.level.map, selected);
    if (obstacle) setText(this.obstacleName, obstacle.def.name);
    if (this.obstaclePanel.hidden === Boolean(obstacle)) this.obstaclePanel.hidden = !obstacle;
    if (over) {
      setText(
        this.resultText,
        world.status === 'won'
          ? `You held the ${world.level.name.toLowerCase()}!`
          : 'The dinos got through.',
      );
    }
    const goOn = world.status === 'won' && this.hasNextLevel;
    if (this.nextLevel.hidden === goOn) this.nextLevel.hidden = !goOn;
    if (this.result.hidden === over) this.result.hidden = !over;
  }

  private updateTowerPanel(world: WorldView, selected: Vec2 | null, over: boolean): void {
    const tower = selected && towerAt(world, selected);
    if (tower) {
      setText(this.towerName, tower.def.name);
      const stats = towerStats(world, tower);
      setText(this.towerRange, `${stats.range} tiles`);
      const price = salePrice(world.level, stats);
      setText(this.salePrice, `+${price}`);
      setName(this.sell, `Sell for ${price}`);
    }
    const open = Boolean(tower);
    // Also disabled while hidden, so that it gives up focus.
    setEnabled(this.sell, open && !over);
    if (this.towerPanel.hidden === open) this.towerPanel.hidden = !open;
  }
}

/** After a mouse click, gives Enter and Space back to the game. */
function blurAfterMouse(button: HTMLButtonElement, click: MouseEvent): void {
  if (click.detail > 0) button.blur();
}

/** Skips unchanged text so the page is not laid out again every frame. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** Puts an icon on a button instead of any before. */
function setIcon(button: HTMLButtonElement, icon: Icon): void {
  if (button.querySelector('svg')?.dataset.icon !== icon) button.replaceChildren(createIcon(icon));
}

/** Names a button that shows no words, for screen readers and for whoever points at it. */
function setName(button: HTMLButtonElement, name: string, key?: string): void {
  if (button.ariaLabel !== name) button.ariaLabel = name;
  const tip = key ? `${name} (${key})` : name;
  if (button.dataset.tip !== tip) button.dataset.tip = tip;
}

function setPressed(button: HTMLButtonElement, pressed: boolean): void {
  const value = String(pressed);
  if (button.ariaPressed !== value) button.ariaPressed = value;
}

function setEnabled(button: HTMLButtonElement, enabled: boolean): void {
  if (button.disabled !== enabled) return;
  // A disabled button that keeps focus can swallow the game's keyboard shortcuts.
  if (!enabled) button.blur();
  button.disabled = !enabled;
}
