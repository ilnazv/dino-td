import { WebGLRenderer } from 'three';
import type { LevelDef } from '../../sim/types';
import { hasGraphicsCard, resizeRenderer } from '../stage';
import { Film } from './film';
import { FilmSet } from './filmSet';
import { type Line, lineAt } from './lines';

/** Draws the jungle's intro live. It starts again when it is over. */
export class FilmView {
  private readonly renderer: WebGLRenderer;
  private readonly set: FilmSet;
  private readonly film: Film;
  private seconds = 0;

  /** Building it takes a moment, in which the page stands still. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    level: LevelDef,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: hasGraphicsCard() });
    this.renderer.shadowMap.enabled = true;
    this.set = new FilmSet(level);
    this.film = new Film(this.set);
    new ResizeObserver(() => this.fit()).observe(canvas);
  }

  /** Goes to this many seconds from the start. */
  startAt(seconds: number): void {
    this.seconds = seconds % this.film.seconds;
  }

  /** What the film says right now. */
  get line(): Line | null {
    return lineAt(this.seconds);
  }

  /** Lets some time pass and draws the next picture. */
  move(seconds: number): void {
    this.seconds = (this.seconds + seconds) % this.film.seconds;
    const still = this.film.show(this.seconds);
    this.set.village.update(still ? 0 : seconds, Number.POSITIVE_INFINITY);
    this.renderer.render(this.set.scene, this.set.camera);
  }

  private fit(): void {
    const aspect = resizeRenderer(this.renderer, this.canvas);
    if (aspect === null) return;
    this.set.fit(aspect);
    this.move(0);
  }
}
