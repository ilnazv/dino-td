import type { FilmMaker } from '../render/films/films';
import { FilmView } from '../render/films/filmView';
import type { LevelDef } from '../sim/types';
import { Caption } from '../ui/caption';

/** Longest frame to catch up on, so that a hidden page does not skip ahead. */
const MAX_FRAME_SECONDS = 0.25;

/** Plays the intro of a world over the whole page, again and again. */
export class FilmLoop {
  /** Built when it is asked for, as that takes a moment. */
  private view: FilmView | null = null;
  private nextFrame = 0;

  private readonly caption = new Caption();

  constructor(place: HTMLElement) {
    place.after(this.caption.element);
  }

  /** Starts this many seconds after the beginning. */
  play(level: LevelDef, create: FilmMaker, from: number): void {
    this.stop();
    const canvas = document.createElement('canvas');
    canvas.className = 'film';
    canvas.ariaLabel = 'Film';
    this.caption.element.before(canvas);
    const view = new FilmView(canvas, level, create, true);
    this.view = view;
    view.startAt(from);
    let last = performance.now();
    const frame = () => {
      const now = performance.now();
      view.move(Math.min((now - last) / 1000, MAX_FRAME_SECONDS));
      this.caption.show(view.line);
      last = now;
      this.nextFrame = requestAnimationFrame(frame);
    };
    this.nextFrame = requestAnimationFrame(frame);
  }

  stop(): void {
    this.view?.dispose();
    this.view = null;
    this.caption.show(null);
    cancelAnimationFrame(this.nextFrame);
  }
}
