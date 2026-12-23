import { obstacleAt } from '../sim/obstacles';
import { towerStats } from '../sim/stats';
import type { TowerDef, Vec2 } from '../sim/types';
import { salePrice, towerAt } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { getElement } from './dom';
import { WaveAnnouncement } from './waveAnnouncement';

export interface HudHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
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
  private readonly towerPanel = getElement('tower-panel', HTMLDivElement);
  private readonly towerName = getElement('tower-name', HTMLOutputElement);
  private readonly towerRange = getElement('tower-range', HTMLOutputElement);
  private readonly sell = getElement('sell', HTMLButtonElement);
  private readonly obstaclePanel = getElement('obstacle-panel', HTMLDivElement);
  private readonly obstacleName = getElement('obstacle-name', HTMLOutputElement);
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly nextLevel = getElement('next-level', HTMLButtonElement);
  private readonly announcement = new WaveAnnouncement();
  private readonly towerBar = getElement('towers', HTMLDivElement);
  private readonly towerButtons = new Map<
    TowerDef,
    { readonly button: HTMLButtonElement; readonly label: string }
  >();

  /** Whether a level comes after this one. If so, winning offers to go on to it. */
  hasNextLevel = false;

  constructor(private readonly handlers: HudHandlers) {
    this.startWave.addEventListener('click', handlers.onStartWave);
    this.pause.addEventListener('click', handlers.onTogglePause);
    this.sell.addEventListener('click', handlers.onSellTower);
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);
    this.nextLevel.addEventListener('click', handlers.onNextLevel);
    const restartLevel = getElement('restart-level', HTMLButtonElement);
    restartLevel.addEventListener('click', (event) => {
      handlers.onRestart();
      blurAfterMouse(restartLevel, event);
    });
    getElement('main-menu', HTMLButtonElement).addEventListener('click', handlers.onMainMenu);
  }

  set visible(visible: boolean) {
    this.root.hidden = !visible;
  }

  /** Offers these towers instead of any before. */
  showTowers(towers: readonly TowerDef[]): void {
    this.towerBar.replaceChildren();
    this.towerButtons.clear();
    towers.forEach((tower, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', (event) => {
        this.handlers.onPickTower(index);
        blurAfterMouse(button, event);
      });
      this.towerBar.append(button);
      this.towerButtons.set(tower, { button, label: `${index + 1}: ${tower.name}` });
    });
  }

  update(world: WorldView, selected: Vec2 | null, picked: TowerDef | null): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    setText(this.pause, world.paused ? 'Resume' : 'Pause');
    setEnabled(this.startWave, world.status === 'ready');
    setEnabled(this.pause, world.status === 'wave');

    const over = world.status === 'won' || world.status === 'lost';
    for (const [tower, { button, label }] of this.towerButtons) {
      // The price is the one in this game.
      setText(button, `${label} (${towerStats(world, { def: tower }).cost})`);
      setEnabled(button, !over);
      const pressed = String(tower === picked);
      if (button.ariaPressed !== pressed) button.ariaPressed = pressed;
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
      setText(this.sell, `Sell for ${salePrice(world.level, stats)}`);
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

function setEnabled(button: HTMLButtonElement, enabled: boolean): void {
  if (button.disabled !== enabled) return;
  // A disabled button that keeps focus can swallow the game's keyboard shortcuts.
  if (!enabled) button.blur();
  button.disabled = !enabled;
}
