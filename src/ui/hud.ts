import type { TowerDef, Vec2 } from '../sim/types';
import type { World } from '../sim/world';
import { getElement } from './dom';

export interface HudHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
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
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly towerButtons = new Map<TowerDef, HTMLButtonElement>();

  constructor(towers: readonly TowerDef[], handlers: HudHandlers) {
    this.startWave.addEventListener('click', handlers.onStartWave);
    this.pause.addEventListener('click', handlers.onTogglePause);
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);

    const towerBar = getElement('towers', HTMLDivElement);
    towers.forEach((tower, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${index + 1}: ${tower.name} (${tower.cost})`;
      button.addEventListener('click', (event) => {
        handlers.onPickTower(index);
        // After a mouse click, give Enter and Space back to the game.
        if (event.detail > 0) button.blur();
      });
      towerBar.append(button);
      this.towerButtons.set(tower, button);
    });
  }

  update(world: World, selected: Vec2 | null, picked: TowerDef | null): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    setText(this.pause, world.paused ? 'Resume' : 'Pause');
    setEnabled(this.startWave, world.status === 'ready');
    setEnabled(this.pause, world.status === 'wave');

    const over = world.status === 'won' || world.status === 'lost';
    for (const [tower, button] of this.towerButtons) {
      setEnabled(button, !over);
      const pressed = String(tower === picked);
      if (button.ariaPressed !== pressed) button.ariaPressed = pressed;
    }
    if (over) {
      setText(
        this.resultText,
        world.status === 'won' ? 'You held the valley!' : 'The dinos got through.',
      );
    }
    if (this.result.hidden === over) this.result.hidden = !over;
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
