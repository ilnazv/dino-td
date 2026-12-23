import { towerStats } from '../sim/stats';
import type { TowerDef, Vec2 } from '../sim/types';
import { salePrice, towerAt } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { getElement } from './dom';

export interface HudHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
  /** Sells the selected tower. */
  onSellTower(): void;
  onRestart(): void;
}

/** The HTML overlay that shows game status. */
export class Hud {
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
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly towerButtons = new Map<
    TowerDef,
    { readonly button: HTMLButtonElement; readonly label: string }
  >();

  constructor(towers: readonly TowerDef[], handlers: HudHandlers) {
    this.startWave.addEventListener('click', handlers.onStartWave);
    this.pause.addEventListener('click', handlers.onTogglePause);
    this.sell.addEventListener('click', handlers.onSellTower);
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);

    const towerBar = getElement('towers', HTMLDivElement);
    towers.forEach((tower, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', (event) => {
        handlers.onPickTower(index);
        // After a mouse click, give Enter and Space back to the game.
        if (event.detail > 0) button.blur();
      });
      towerBar.append(button);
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
    this.updateTowerPanel(world, selected, over);
    if (over) {
      setText(
        this.resultText,
        world.status === 'won'
          ? `You held the ${world.level.name.toLowerCase()}!`
          : 'The dinos got through.',
      );
    }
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
