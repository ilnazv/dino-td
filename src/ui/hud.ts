import type { Vec2 } from '../sim/types';
import type { World } from '../sim/world';
import { getElement } from './dom';

/** The HTML overlay that shows game status. */
export class Hud {
  private readonly escaped = getElement('escaped', HTMLOutputElement);
  private readonly selected = getElement('selected', HTMLOutputElement);
  private readonly pause = getElement('pause', HTMLButtonElement);

  constructor(onTogglePause: () => void) {
    this.pause.addEventListener('click', onTogglePause);
  }

  update(world: World, selected: Vec2 | null): void {
    setText(this.escaped, String(world.escaped));
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    setText(this.pause, world.paused ? 'Resume' : 'Pause');
  }
}

/** Skips unchanged text so the page is not laid out again every frame. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
