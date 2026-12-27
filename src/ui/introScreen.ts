import { Caption } from './caption';
import { getElement } from './dom';

export interface IntroHandlers {
  /** Ends the film before its end, or leaves it afterwards. */
  onMap(): void;
  onPlay(): void;
}

/** The page while the intro plays: its lines, a way out, and what comes next. */
export class IntroScreen {
  private readonly root = getElement('intro', HTMLElement);
  private readonly skip = getElement('skip-intro', HTMLButtonElement);
  private readonly choices = getElement('intro-choices', HTMLDivElement);
  private readonly start = getElement('intro-play', HTMLButtonElement);
  private readonly caption = new Caption();

  constructor(handlers: IntroHandlers) {
    this.root.append(this.caption.element);
    this.skip.addEventListener('click', handlers.onMap);
    getElement('intro-map', HTMLButtonElement).addEventListener('click', handlers.onMap);
    this.start.addEventListener('click', handlers.onPlay);
    window.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape' && this.isOpen) handlers.onMap();
    });
  }

  private get isOpen(): boolean {
    return !this.root.hidden && !this.root.inert;
  }

  /** Opens it with a new canvas to draw the film on. */
  open(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    this.root.prepend(canvas);
    this.root.hidden = false;
    this.root.inert = false;
    this.skip.hidden = false;
    this.choices.hidden = true;
    return canvas;
  }

  /** Shows what the film says, and once it is over, what the player can do. */
  update(line: Parameters<Caption['show']>[0], over: boolean): void {
    this.caption.show(line);
    if (!over || !this.choices.hidden) return;
    this.skip.hidden = true;
    this.choices.hidden = false;
    this.start.focus();
  }

  /** Leaves only the picture, while the level is built behind it. */
  clear(): void {
    this.root.inert = true;
    this.choices.hidden = true;
    this.caption.show(null);
  }

  close(): void {
    this.root.hidden = true;
    this.caption.show(null);
  }
}
