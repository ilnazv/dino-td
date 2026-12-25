import { obstacleAt } from '../sim/obstacles';
import { towerStats } from '../sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../sim/types';
import { canStartWave, canUpgrade, earlyStartBonus, salePrice, towerAt } from '../sim/world';
import type { TowerView, WorldView } from '../sim/worldView';
import { getElement } from './dom';
import { createIcon, createPicture, type Icon, type Pictures } from './icons';
import { TowerCard } from './towerCard';
import { WaveAnnouncement } from './waveAnnouncement';

/** How many times faster than normal the player can let the game run. */
const SPEEDS = [1, 2, 3];

/** What the interface shows besides the world. */
export interface HudState {
  readonly selected: Vec2 | null;
  readonly picked: TowerDef | null;
  readonly speed: number;
  /** The share of the wait left until another wave can be started, from 1 down to 0. */
  readonly waveWait: number;
}

export interface HudHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
  /** `speed` is how many times faster than normal the game should run. */
  onChooseSpeed(speed: number): void;
  /** Turns the selected tower into its upgrade with this id. */
  onUpgradeTower(to: string): void;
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
  private readonly earlyBonus = document.createElement('span');
  private readonly pause = getElement('pause', HTMLButtonElement);
  private readonly speedButtons = new Map<number, HTMLButtonElement>();
  private readonly towerPanel = getElement('tower-panel', HTMLDivElement);
  private readonly builtTower = new TowerCard(getElement('built-tower', HTMLDivElement));
  private readonly upgrades = getElement('upgrades', HTMLFieldSetElement);
  /** The upgrades on offer, by id, and the tower they are for. */
  private readonly upgradeButtons = new Map<string, HTMLButtonElement>();
  private upgradesOf: TowerView['def'] | null = null;
  private readonly sell = getElement('sell', HTMLButtonElement);
  private readonly salePrice = document.createElement('span');
  private readonly obstaclePanel = getElement('obstacle-panel', HTMLDivElement);
  private readonly obstacleName = getElement('obstacle-name', HTMLOutputElement);
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly nextLevel = getElement('next-level', HTMLButtonElement);
  private readonly announcement = new WaveAnnouncement();
  private readonly offeredPanel = getElement('offered-tower', HTMLDivElement);
  private readonly offeredTower = new TowerCard(this.offeredPanel);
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
    this.startWave.append(createIcon('nextWave'), this.earlyBonus);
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
      button.setAttribute('aria-describedby', this.offeredPanel.id);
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

  update(world: WorldView, { selected, picked, speed, waveWait }: HudState): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    const bonus = earlyStartBonus(world);
    setText(this.earlyBonus, bonus > 0 ? `+${bonus}` : '');
    setName(
      this.startWave,
      bonus > 0 ? `Start wave early for ${bonus} money` : 'Start wave',
      'Enter',
    );
    setIcon(this.pause, world.paused ? 'resume' : 'pause');
    setName(this.pause, world.paused ? 'Resume' : 'Pause', 'Space');
    setEnabled(this.startWave, canStartWave(world) && waveWait === 0);
    this.startWave.style.setProperty('--wait', String(canStartWave(world) ? waveWait : 0));
    setEnabled(this.pause, world.status === 'wave');

    for (const [each, button] of this.speedButtons) setPressed(button, each === speed);

    const over = world.status === 'won' || world.status === 'lost';
    for (const [tower, { button, price, label }] of this.towerButtons) {
      // The price is the one in this game.
      const { cost } = towerStats(world, { def: tower });
      setText(price, String(cost));
      const name = `${label} (${cost})`;
      if (button.ariaLabel !== name) button.ariaLabel = name;
      setEnabled(button, !over);
      setPressed(button, tower === picked);
    }
    this.announcement.update(world);
    this.updateOfferedTower(world, picked);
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

  /** Describes the tower whose button is pointed at or has the keyboard, or else the picked one. */
  private updateOfferedTower(world: WorldView, picked: TowerDef | null): void {
    const pointedAt = [...this.towerButtons].find(([, { button }]) =>
      button.matches(':hover, :focus-visible'),
    );
    const def = pointedAt?.[0] ?? picked;
    if (def) this.offeredTower.show(world, { def });
    if (this.offeredPanel.hidden === Boolean(def)) this.offeredPanel.hidden = !def;
  }

  private updateTowerPanel(world: WorldView, selected: Vec2 | null, over: boolean): void {
    const tower = selected && towerAt(world, selected);
    if (tower) {
      this.builtTower.show(world, tower);
      const price = salePrice(world.level, tower);
      setText(this.salePrice, `+${price}`);
      setName(this.sell, `Sell for ${price}`);
    }
    this.updateUpgrades(world, tower);
    const open = Boolean(tower);
    // Also disabled while hidden, so that it gives up focus.
    setEnabled(this.sell, open && !over);
    if (this.towerPanel.hidden === open) this.towerPanel.hidden = !open;
  }

  /** Offers what the selected tower can be turned into. */
  private updateUpgrades(world: WorldView, tower: TowerView | null | undefined): void {
    const def = tower?.def ?? null;
    if (def !== this.upgradesOf) {
      this.upgradesOf = def;
      this.upgradeButtons.clear();
      for (const upgrade of def?.upgrades ?? []) {
        const { cost } = towerStats(world, { def: upgrade });
        const button = document.createElement('button');
        button.type = 'button';
        button.append(upgrade.name, createIcon('money'), String(cost));
        button.ariaLabel = `Upgrade to ${upgrade.name} for ${cost}`;
        button.dataset.tip = upgrade.description;
        button.addEventListener('click', () => this.handlers.onUpgradeTower(upgrade.id));
        this.upgradeButtons.set(upgrade.id, button);
      }
      this.upgrades.replaceChildren(...this.upgradeButtons.values());
      this.upgrades.hidden = this.upgradeButtons.size === 0;
    }
    if (!tower) return;
    for (const [id, button] of this.upgradeButtons)
      setEnabled(button, canUpgrade(world, tower, id));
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
