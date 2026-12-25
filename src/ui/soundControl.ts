import { blurAfterMouse, setIcon, setName, setText } from './dom';

const channels = { music: 'Music', effects: 'Effects' } as const;
type Channel = keyof typeof channels;

export interface SoundHandlers {
  onToggleMuted(): void;
  /** `level` is from 0 to 1. */
  onChooseVolume(channel: Channel, level: number): void;
}

/** A button that opens a panel with the volumes and mute, on whichever screen is open. */
export class SoundControl {
  private readonly root = document.createElement('div');
  private readonly button = document.createElement('button');
  private readonly panel = document.createElement('div');
  private readonly mute = document.createElement('button');
  private readonly sliders = new Map<Channel, HTMLInputElement>();

  constructor(handlers: SoundHandlers) {
    const { root, button, panel, mute } = this;
    root.className = 'sound';
    panel.className = 'panel sound-panel';
    panel.id = 'sound-panel';
    button.type = 'button';
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', (event) => {
      this.open = Boolean(panel.hidden);
      blurAfterMouse(button, event);
    });
    for (const [channel, name] of Object.entries(channels) as [Channel, string][]) {
      const label = document.createElement('label');
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.max = '100';
      slider.step = '5';
      slider.addEventListener('input', () =>
        handlers.onChooseVolume(channel, Number(slider.value) / 100),
      );
      // Gives the keyboard back to the game.
      slider.addEventListener('pointerup', () => slider.blur());
      label.append(name, slider);
      panel.append(label);
      this.sliders.set(channel, slider);
    }
    mute.type = 'button';
    mute.addEventListener('click', (event) => {
      handlers.onToggleMuted();
      blurAfterMouse(mute, event);
    });
    panel.append(mute);
    root.append(button, panel);
    setName(button, 'Sound');
    this.open = false;
    window.addEventListener(
      'pointerdown',
      ({ target }) => {
        if (!(target instanceof Node && root.contains(target))) this.open = false;
      },
      true,
    );
  }

  /** Moves it to the start of another part of the page. */
  placeIn(host: HTMLElement): void {
    this.open = false;
    host.prepend(this.root);
  }

  show(levels: Readonly<Record<Channel, number>>, muted: boolean): void {
    setIcon(this.button, muted ? 'soundOff' : 'soundOn');
    setText(this.mute, muted ? 'Sound on' : 'Mute');
    for (const [channel, slider] of this.sliders) {
      slider.value = String(muted ? 0 : Math.round(levels[channel] * 100));
    }
  }

  private set open(open: boolean) {
    this.panel.hidden = !open;
    this.button.ariaExpanded = String(open);
  }
}
