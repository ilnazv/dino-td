/** Pictures that are looked at, so that one long wait, such as in a hidden page, does not count. */
const PICTURES = 9;
/** Seconds between two pictures above which a film is no fun to watch. */
const TOO_LONG = 1 / 14;

/** Notices when a computer is too slow for a film. */
export class Pace {
  private readonly waits: number[] = [];

  /** Takes the seconds since the picture before. */
  add(seconds: number): void {
    this.waits.push(seconds);
    if (this.waits.length > PICTURES) this.waits.shift();
  }

  get tooSlow(): boolean {
    if (this.waits.length < PICTURES) return false;
    const middle = [...this.waits].sort((a, b) => a - b)[Math.floor(PICTURES / 2)] ?? 0;
    return middle > TOO_LONG;
  }
}
