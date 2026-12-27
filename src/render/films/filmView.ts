import { WebGLRenderer } from 'three';
import type { LevelDef } from '../../sim/types';
import { hasGraphicsCard, resizeRenderer } from '../stage';
import { FilmSet } from './filmSet';
import { RIDE_SECONDS, Ride } from './ride';

/** Draws the jungle's intro live. So far it has one shot, which starts again when it is over. */
export class FilmView {
  private readonly renderer: WebGLRenderer;
  private readonly set: FilmSet;
  private readonly ride: Ride;
  private seconds = 0;

  /** Building it takes a moment, in which the page stands still. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    level: LevelDef,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: hasGraphicsCard() });
    this.renderer.shadowMap.enabled = true;
    this.set = new FilmSet(level);
    this.ride = new Ride(this.set);
    new ResizeObserver(() => this.fit()).observe(canvas);
  }

  /** Lets some time pass and draws the next picture. */
  move(seconds: number): void {
    this.seconds = (this.seconds + seconds) % RIDE_SECONDS;
    this.set.village.update(seconds, Number.POSITIVE_INFINITY);
    this.ride.show(this.seconds);
    this.set.drift(this.seconds);
    this.renderer.render(this.set.scene, this.set.camera);
  }

  private fit(): void {
    const aspect = resizeRenderer(this.renderer, this.canvas);
    if (aspect === null) return;
    this.set.fit(aspect);
    this.move(0);
  }
}
