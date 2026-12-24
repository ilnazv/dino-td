export interface ControlHandlers {
  onSelect(clientX: number, clientY: number): void;
  onCancel(): void;
  onZoom(factor: number): void;
  /** The mouse dragged the map from one place to another. */
  onDrag(from: Pointer, to: Pointer): void;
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

/** How far the mouse moves with a button down, in pixels, before it drags the map instead of clicking. */
const DRAG_DISTANCE = 5;
/** Buttons that drag the map: their `button` when pressed, and their bit in `buttons` while held. */
const DRAG_BUTTONS = new Map([
  [0, 1], // Left
  [1, 4], // Middle
]);

interface Press {
  readonly pointerId: number;
  /** The button's bit in `buttons`. */
  readonly held: number;
  /** Where the map was last dragged to, or where the button went down. */
  last: Pointer;
}

/** Turns mouse and keyboard events into game actions. */
export class Controls {
  /** Last mouse position over the map, or null when the mouse is elsewhere. */
  pointer: Pointer | null = null;
  private readonly held = new Set<string>();
  /** The button that is down on the map, if it can drag. */
  private press: Press | null = null;
  /** Whether the latest press became a drag, so that letting go does not click. */
  private dragged = false;

  constructor(
    private readonly map: HTMLElement,
    private readonly handlers: ControlHandlers,
  ) {
    map.addEventListener('pointermove', (event) => {
      this.pointer = { clientX: event.clientX, clientY: event.clientY };
      this.drag(event);
    });
    map.addEventListener('pointerdown', ({ button, pointerId, clientX, clientY }) => {
      this.endPress();
      this.dragged = false;
      const held = DRAG_BUTTONS.get(button);
      if (held) this.press = { pointerId, held, last: { clientX, clientY } };
    });
    map.addEventListener('pointerup', () => this.endPress());
    map.addEventListener('pointercancel', () => this.endPress());
    // Otherwise the middle button starts the browser's own scrolling.
    map.addEventListener('mousedown', (event) => {
      if (event.button === 1) event.preventDefault();
    });
    map.addEventListener('pointerleave', () => {
      this.pointer = null;
    });
    map.addEventListener('click', (event) => {
      if (!this.dragged) handlers.onSelect(event.clientX, event.clientY);
    });
    map.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      handlers.onCancel();
    });
    map.addEventListener(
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

  private drag({ pointerId, buttons, clientX, clientY }: PointerEvent): void {
    const { press } = this;
    if (press?.pointerId !== pointerId) return;
    // Letting go while another button is down, or outside the window, sends no `pointerup`.
    if (!(buttons & press.held)) {
      this.endPress();
      return;
    }
    const from = press.last;
    if (!this.dragged) {
      if (Math.hypot(clientX - from.clientX, clientY - from.clientY) < DRAG_DISTANCE) return;
      this.dragged = true;
      // Keeps the drag going over the interface and outside the window.
      this.map.setPointerCapture(pointerId);
      this.map.style.cursor = 'grabbing';
    }
    press.last = { clientX, clientY };
    this.handlers.onDrag(from, press.last);
  }

  private endPress(): void {
    this.press = null;
    this.map.style.cursor = '';
  }

  /** Current pan direction, no longer than 1. */
  panDirection(): { right: number; up: number } {
    const right = Number(this.held.has('KeyD')) - Number(this.held.has('KeyA'));
    const up = Number(this.held.has('KeyW')) - Number(this.held.has('KeyS'));
    const scale = right !== 0 && up !== 0 ? Math.SQRT1_2 : 1;
    return { right: right * scale, up: up * scale };
  }
}
