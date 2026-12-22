import type { Vec2 } from '../sim/types';
import type { World } from '../sim/world';
import { getElement } from './dom';

export interface HudHandlers {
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

  constructor(handlers: HudHandlers) {
    this.startWave.addEventListener('click', handlers.onStartWave);
    this.pause.addEventListener('click', handlers.onTogglePause);
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);
  }

  update(world: World, selected: Vec2 | null): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    setText(this.pause, world.paused ? 'Resume' : 'Pause');
    setEnabled(this.startWave, world.status === 'ready');
    setEnabled(this.pause, world.status === 'wave');

    const over = world.status === 'won' || world.status === 'lost';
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
