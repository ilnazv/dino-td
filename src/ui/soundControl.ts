import { blurAfterMouse, setIcon, setName } from './dom';

export interface SoundHandlers {
  onToggleMuted(): void;
  /** `level` is from 0 to 1. */
  onChooseVolume(level: number): void;
}

/** A button that mutes the game and a slider for its volume, on whichever screen is open. */
export class SoundControl {
  private readonly root = document.createElement('div');
  private readonly mute = document.createElement('button');
  private readonly slider = document.createElement('input');

  constructor(handlers: SoundHandlers) {
    const { root, mute, slider } = this;
    root.className = 'sound';
    mute.type = 'button';
    mute.addEventListener('click', (event) => {
      handlers.onToggleMuted();
      blurAfterMouse(mute, event);
    });
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '5';
    slider.ariaLabel = 'Volume';
    slider.addEventListener('input', () => handlers.onChooseVolume(Number(slider.value) / 100));
    // Gives the keyboard back to the game.
    slider.addEventListener('pointerup', () => slider.blur());
    root.append(mute, slider);
  }

  /** Moves it to the start of another part of the page. */
  placeIn(host: HTMLElement): void {
    host.prepend(this.root);
  }

  show(level: number, muted: boolean): void {
    setIcon(this.mute, muted || level === 0 ? 'soundOff' : 'soundOn');
    setName(this.mute, muted ? 'Sound on' : 'Mute');
    this.slider.value = String(muted ? 0 : Math.round(level * 100));
  }
}
