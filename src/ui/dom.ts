import { createIcon, type Icon } from './icons';

/** Finds an element of the page, failing loudly if it is missing or the wrong kind. */
export function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`The page needs a ${type.name} with id "${id}"`);
  return element;
}

/** After a mouse click, gives Enter and Space back to the game. */
export function blurAfterMouse(button: HTMLButtonElement, click: MouseEvent): void {
  if (click.detail > 0) button.blur();
}

/** Skips unchanged text so the page is not laid out again every frame. */
export function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** Names a button that shows no words, for screen readers and for whoever points at it. */
export function setName(button: HTMLButtonElement, name: string, key?: string): void {
  if (button.ariaLabel !== name) button.ariaLabel = name;
  const tip = key ? `${name} (${key})` : name;
  if (button.dataset.tip !== tip) button.dataset.tip = tip;
}

/** Puts an icon on a button instead of any before. */
export function setIcon(button: HTMLButtonElement, icon: Icon): void {
  if (button.querySelector('svg')?.dataset.icon !== icon) button.replaceChildren(createIcon(icon));
}

export function setPressed(button: HTMLButtonElement, pressed: boolean): void {
  const value = String(pressed);
  if (button.ariaPressed !== value) button.ariaPressed = value;
}

export function setEnabled(button: HTMLButtonElement, enabled: boolean): void {
  if (button.disabled !== enabled) return;
  // A disabled button that keeps focus can swallow the game's keyboard shortcuts.
  if (!enabled) button.blur();
  button.disabled = !enabled;
}
