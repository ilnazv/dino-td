import type { LevelDef } from '../sim/types';
import { getElement } from './dom';

export interface MenuHandlers {
  onStart(): void;
  onChooseLevel(level: LevelDef): void;
}

/** The main menu, and the list of levels behind its second button. */
export class Menu {
  private readonly root = getElement('menu', HTMLElement);
  private readonly home = getElement('menu-home', HTMLDivElement);
  private readonly start = getElement('start', HTMLButtonElement);
  private readonly choose = getElement('choose-level', HTMLButtonElement);
  private readonly levels = getElement('menu-levels', HTMLDivElement);
  private readonly levelList = getElement('level-list', HTMLUListElement);
  private readonly levelHint = getElement('level-hint', HTMLParagraphElement);
  private readonly backButton = getElement('menu-back', HTMLButtonElement);

  constructor(private readonly handlers: MenuHandlers) {
    this.start.addEventListener('click', handlers.onStart);
    this.choose.addEventListener('click', () => this.showLevels());
    this.backButton.addEventListener('click', () => this.back());
  }

  /** Opens the main menu. Only unlocked levels can be chosen from its list. */
  open(levels: readonly LevelDef[], isUnlocked: (level: LevelDef) => boolean): void {
    this.levelList.replaceChildren(
      ...levels.map((level, index) => this.createLevel(level, index + 1, isUnlocked(level))),
    );
    this.levelHint.hidden = levels.every(isUnlocked);
    this.root.hidden = false;
    this.showHome();
    this.start.focus();
  }

  close(): void {
    this.root.hidden = true;
  }

  /** Returns from the list of levels to the main menu. */
  back(): void {
    if (this.levels.hidden) return;
    this.showHome();
    this.choose.focus();
  }

  private showHome(): void {
    this.levels.hidden = true;
    this.home.hidden = false;
  }

  private showLevels(): void {
    this.home.hidden = true;
    this.levels.hidden = false;
    const open = this.levelList.querySelector<HTMLButtonElement>('button:enabled');
    (open ?? this.backButton).focus();
  }

  private createLevel(level: LevelDef, number: number, unlocked: boolean): HTMLLIElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${number}. ${level.name}${unlocked ? '' : ' (locked)'}`;
    button.disabled = !unlocked;
    button.addEventListener('click', () => this.handlers.onChooseLevel(level));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }
}
