export interface ControlHandlers {
  onSelect(clientX: number, clientY: number): void;
  onCancel(): void;
  onZoom(factor: number): void;
  /** `index` counts from 0, so key 1 gives 0. */
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
}

export interface Pointer {
  readonly clientX: number;
  readonly clientY: number;
}

const PAN_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

/** Turns mouse and keyboard events into game actions. */
export class Controls {
  /** Last mouse position over the map, or null when the mouse is elsewhere. */
  pointer: Pointer | null = null;
  private readonly held = new Set<string>();

  constructor(canvas: HTMLCanvasElement, handlers: ControlHandlers) {
    canvas.addEventListener('pointermove', ({ clientX, clientY }) => {
      this.pointer = { clientX, clientY };
    });
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null;
    });
    canvas.addEventListener('click', (event) => handlers.onSelect(event.clientX, event.clientY));
    canvas.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      handlers.onCancel();
    });
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        if (event.deltaY !== 0) handlers.onZoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
      },
      { passive: false },
    );

    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (PAN_KEYS.has(event.code)) this.held.add(event.code);
      if (event.repeat) return;
      if (event.code === 'Escape') handlers.onCancel();
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1];
      if (digit) handlers.onPickTower(Number(digit) - 1);
      // A focused button already reacts to Space and Enter by itself.
      if (event.target instanceof HTMLButtonElement) return;
      if (event.code === 'Enter' || event.code === 'NumpadEnter') handlers.onStartWave();
      if (event.code === 'Space') {
        event.preventDefault();
        handlers.onTogglePause();
      }
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  /** Current pan direction, no longer than 1. */
  panDirection(): { right: number; up: number } {
    const right = Number(this.held.has('KeyD')) - Number(this.held.has('KeyA'));
    const up = Number(this.held.has('KeyW')) - Number(this.held.has('KeyS'));
    const scale = right !== 0 && up !== 0 ? Math.SQRT1_2 : 1;
    return { right: right * scale, up: up * scale };
  }
}
