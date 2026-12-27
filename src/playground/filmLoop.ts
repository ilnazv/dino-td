import { valleyLevel } from '../data/levels';
import { FilmView } from '../render/films/filmView';
import { Caption } from '../ui/caption';

/** Longest frame to catch up on, so that a hidden page does not skip ahead. */
const MAX_FRAME_SECONDS = 0.25;

/** Plays the jungle's intro over the whole page, again and again. */
export class FilmLoop {
  /** Built when it is first asked for, as that takes a moment. */
  private view: FilmView | null = null;
  private nextFrame = 0;

  private readonly caption = new Caption();

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.after(this.caption.element);
  }

  /** Starts this many seconds after the beginning. */
  play(from: number): void {
    this.stop();
    this.canvas.hidden = false;
    this.view ??= new FilmView(this.canvas, valleyLevel, true);
    const { view } = this;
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
    this.canvas.hidden = true;
    this.caption.show(null);
    cancelAnimationFrame(this.nextFrame);
  }
}
