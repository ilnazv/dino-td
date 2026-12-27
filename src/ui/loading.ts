import { getElement } from './dom';

/** Milliseconds that browsers need to start the animation. If the script stops the page sooner, it stands still. */
const START = 50;

/** What the player sees while a level is built. */
export interface Cover {
  /** Resolves once it is on the screen, so that the page may stop. */
  show(level: string): Promise<void>;
  /** Takes it away when what is below it has been drawn. */
  hide(): Promise<void>;
}

/** Covers the page while a level is built, which stops everything that a script moves. */
export class Loading implements Cover {
  private readonly root = getElement('loading', HTMLElement);
  private readonly text = getElement('loading-level', HTMLParagraphElement);

  /** Shows the cover. Resolves once it is on the screen and moves, so that the page may stop. */
  async show(level: string): Promise<void> {
    this.text.textContent = level;
    this.root.dataset.open = '';
    await nextFrame();
    await new Promise((resolve) => setTimeout(resolve, START));
  }

  /** Takes the cover away when what is below it has been drawn. */
  async hide(): Promise<void> {
    await nextFrame();
    await nextFrame();
    delete this.root.dataset.open;
  }
}

export function nextFrame(): Promise<unknown> {
  return new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}
