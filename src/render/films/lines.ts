/** Something that the film says. */
export interface Line {
  /** Seconds from the start of the film. */
  readonly from: number;
  readonly to: number;
  readonly text: string;
  /** The name of the game or of a world, in large letters. */
  readonly title?: true;
}

/** What the jungle's intro says. */
export const lines: readonly Line[] = [
  { from: 1, to: 5, text: 'We used to ride them.' },
  { from: 9, to: 12, text: 'Then, one morning, they did not know us.' },
  { from: 14.4, to: 17.3, text: 'So we learned to stand.' },
  { from: 21, to: 24, text: 'Dino TD', title: true },
];

/** What a film with these lines says at some second. */
export function lineAt(lines: readonly Line[], seconds: number): Line | null {
  return lines.find(({ from, to }) => seconds >= from && seconds < to) ?? null;
}
