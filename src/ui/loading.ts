import { getElement } from './dom';

/** Milliseconds that browsers need to start the animation. If the script stops the page sooner, it stands still. */
const START = 50;

/** Covers the page while a level is built, which stops everything that a script moves. */
export class Loading {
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

function nextFrame(): Promise<unknown> {
  return new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}
