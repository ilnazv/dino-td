import { getElement } from './dom';

export interface NewStartHandlers {
  onStartOver(): void;
  onKeep(): void;
}

/** Asks a player who comes back to a newer version of the game whether to start over. */
export class NewStart {
  private readonly dialog = getElement('new-start', HTMLDialogElement);

  constructor(handlers: NewStartHandlers) {
    const answer = (button: string, onAnswer: () => void) =>
      getElement(button, HTMLButtonElement).addEventListener('click', () => {
        this.dialog.close();
        onAnswer();
      });
    answer('start-over', handlers.onStartOver);
    answer('keep-progress', handlers.onKeep);
    // Escape closes the dialog by itself.
    this.dialog.addEventListener('cancel', handlers.onKeep);
  }

  ask(): void {
    this.dialog.showModal();
    // Not on a button, so that a key pressed too early does not give up the progress.
    this.dialog.focus();
  }
}
