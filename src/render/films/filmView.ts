import { WebGLRenderer } from 'three';
import type { LevelDef } from '../../sim/types';
import { free, hasGraphicsCard, resizeRenderer } from '../stage';
import type { Film } from './film';
import { FilmSet } from './filmSet';
import type { FilmMaker } from './films';
import { type Line, lineAt } from './lines';

/** Seconds before the end at which the last picture is. */
const LAST = 0.001;

/** Draws the intro of a world live, on its first level. When it is over, it stays on its last picture or `repeats`. */
export class FilmView {
  private readonly renderer: WebGLRenderer;
  private readonly set: FilmSet;
  private readonly film: Film;
  private readonly resizing = new ResizeObserver(() => this.fit());
  private seconds = 0;
  private waited = 0;

  /** Building it takes a moment, in which the page stands still. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    level: LevelDef,
    create: FilmMaker,
    private readonly repeats = false,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: hasGraphicsCard() });
    this.renderer.shadowMap.enabled = true;
    this.set = new FilmSet(level);
    this.film = create(this.set);
    this.resizing.observe(canvas);
  }

  /** Goes to this many seconds from the start. */
  startAt(seconds: number): void {
    this.seconds = seconds % this.film.seconds;
  }

  /** Whether it is on its last picture to stay. The villagers go on with their day. */
  get over(): boolean {
    return !this.repeats && this.seconds >= this.film.seconds - LAST;
  }

  /** Seconds from its start. */
  get time(): number {
    return this.seconds;
  }

  /** What the film says right now. */
  get line(): Line | null {
    return lineAt(this.film.lines, this.seconds);
  }

  /** Lets some time pass before the film starts, on its first picture. */
  wait(seconds: number): void {
    this.waited += seconds;
    this.film.wait(this.waited);
    this.set.live(seconds, true);
    this.renderer.render(this.set.scene, this.set.camera);
  }

  /** Lets some time pass and draws the next picture. */
  move(seconds: number): void {
    const next = this.seconds + seconds;
    this.seconds = this.repeats
      ? next % this.film.seconds
      : Math.min(next, this.film.seconds - LAST);
    const still = this.film.show(this.seconds);
    this.set.live(seconds, !still);
    this.renderer.render(this.set.scene, this.set.camera);
  }

  /** Gives back everything on the graphics card. It cannot be used afterwards. */
  dispose(): void {
    this.resizing.disconnect();
    this.set.scene.traverse(free);
    this.renderer.dispose();
    // Browsers allow only a few drawing contexts at once.
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  private fit(): void {
    const aspect = resizeRenderer(this.renderer, this.canvas);
    if (aspect === null) return;
    this.set.fit(aspect);
    this.move(0);
  }
}
