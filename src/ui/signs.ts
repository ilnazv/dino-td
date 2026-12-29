/** Below the title, and above the edge of the window. */
const [TOP, BOTTOM] = [64, 8];
const GAP = 6;

interface Stretch {
  readonly top: number;
  readonly bottom: number;
}

/**
 * How far down the middle of a sign stands: as close as it can to where the road leaves the map, but inside the window
 * and clear of the names of levels. `half` is half its height, and `names` are those above, below or behind it.
 */
export function heightOfSign(
  road: number,
  half: number,
  names: readonly Stretch[],
  window: number,
): number {
  const [highest, lowest] = [TOP + half, window - BOTTOM - half];
  const inside = Math.max(highest, Math.min(lowest, road));
  const isFree = (y: number) =>
    y >= highest &&
    y <= lowest &&
    names.every(({ top, bottom }) => y + half < top || y - half > bottom);
  const beside = names.flatMap(({ top, bottom }) => [top - half - GAP, bottom + half + GAP]);
  const free = [inside, ...beside].filter(isFree);
  return free.sort((a, b) => Math.abs(a - road) - Math.abs(b - road))[0] ?? inside;
}
