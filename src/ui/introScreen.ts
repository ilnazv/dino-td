import { Caption } from './caption';
import { getElement } from './dom';

export interface IntroHandlers {
  onPlay(): void;
  /** Leaves the first picture without the film. */
  onMap(): void;
  /** Ends the film before its end. */
  onSkip(): void;
}

/** The page while the intro is open: Play on its first picture, and then its lines and a way out. */
export class IntroScreen {
  private readonly root = getElement('intro', HTMLElement);
  private readonly skip = getElement('skip-intro', HTMLButtonElement);
  private readonly choices = getElement('intro-choices', HTMLDivElement);
  private readonly start = getElement('intro-play', HTMLButtonElement);
  private readonly caption = new Caption();

  constructor(handlers: IntroHandlers) {
    this.root.append(this.caption.element);
    this.skip.addEventListener('click', handlers.onSkip);
    this.start.addEventListener('click', handlers.onPlay);
    getElement('intro-map', HTMLButtonElement).addEventListener('click', handlers.onMap);
    window.addEventListener('keydown', ({ key }) => {
      if (key !== 'Escape' || this.root.hidden || this.root.inert) return;
      if (this.choices.hidden) handlers.onSkip();
      else handlers.onMap();
    });
  }

  /** Opens it with a new canvas to draw the film on. */
  open(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    this.root.prepend(canvas);
    this.root.hidden = false;
    this.root.inert = false;
    this.roll();
    return canvas;
  }

  /** Asks whether to play, under the name of the game. */
  offer(): void {
    this.caption.show({ text: 'Dino TD', title: true });
    this.skip.hidden = true;
    this.choices.hidden = false;
    this.start.focus();
  }

  /** Makes way for the film. */
  roll(): void {
    this.caption.show(null);
    this.skip.hidden = false;
    this.choices.hidden = true;
  }

  /** Shows what the film says. */
  say(line: Parameters<Caption['show']>[0]): void {
    this.caption.show(line);
  }

  /** Leaves only the picture, while the level is built behind it. */
  clear(): void {
    this.root.inert = true;
    this.caption.show(null);
  }

  close(): void {
    this.root.hidden = true;
    this.caption.show(null);
  }
}
