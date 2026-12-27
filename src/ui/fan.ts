import { clamp, type Place } from './place';

/** The angle between two medallions next to each other, in radians. */
const SPREAD = 1.1;
/** Least distance between the middle and the medallions closest to it, in pixels. */
const RADIUS = 92;
/** Room that a medallion with its tag takes around its middle. */
const ROOM = 40;
/** Room between a description and the edge of the window or the medallions. */
const GAP = 8;

/** Medallions spread out over a place on the map, or under it where there is no room above. */
export interface Fan {
  /** The middle on the page, in pixels. */
  readonly x: number;
  readonly y: number;
  /** The distance from there to the closest medallions. */
  readonly inner: number;
  readonly down: boolean;
  /** How far it reaches to each side, and where it starts at the top of the page. */
  readonly reach: number;
  readonly top: number;
}

/**
 * Lays out `count` medallions next to each other, and more up to `beyond` pixels further out. `tile` is how wide the
 * map draws a tile, and `back` the room needed on the side without medallions, given the distance to them.
 */
export function layFan(
  middle: Place,
  tile: number,
  { count, beyond = 0, back }: { count: number; beyond?: number; back: (inner: number) => number },
): Fan {
  // Closer to the camera, what is in the middle needs more room.
  const inner = Math.max(RADIUS, tile * 0.75);
  const out = count > 0 ? inner + beyond + ROOM : 0;
  const reach = Math.max(inner, Math.sin(angleOf(count - 1, count)) * (inner + beyond)) + ROOM;
  const top = barBottom();
  const bottom = window.innerHeight;
  const { clientX, clientY } = middle;
  const down = clientY - out < top && clientY + out < bottom;
  const [above, below] = down ? [back(inner), out] : [out, back(inner)];
  // Stays in reach when the place is near the edge of the window or out of sight.
  const x = clamp(clientX, reach, window.innerWidth - reach);
  const y = clamp(clientY, top + above, bottom - below);
  return { x, y, inner, down, reach, top: y - above };
}

/** The direction of a medallion from the middle, in radians to the right of straight up. */
export function angleOf(index: number, count: number): number {
  return (index - (count - 1) / 2) * SPREAD;
}

/** Least distance between a tile and the medallions around it, and between two of those, in pixels. */
const RING_RADIUS = 64;
const RING_STEP = 86;

/** Lays out `count` medallions close around a tile, which `tile` is the width of, with the middle one above it. */
export function layRing(middle: Place, tile: number, count: number): Fan {
  const apart = count > 1 ? RING_STEP / 2 / Math.sin(Math.PI / count) : 0;
  const inner = Math.max(RING_RADIUS, tile * 0.75, apart);
  const reach = inner + ROOM;
  // The outermost ones are on the other side of the tile.
  const back = Math.max(0, -Math.cos(ringAngleOf(count - 1, count))) * inner + ROOM;
  const top = barBottom();
  const bottom = window.innerHeight;
  const { clientX, clientY } = middle;
  // Turned around where there is no room above.
  const down = clientY - reach < top && clientY + reach < bottom;
  const [above, below] = down ? [back, reach] : [reach, back];
  const x = clamp(clientX, reach, window.innerWidth - reach);
  const y = clamp(clientY, top + above, bottom - below);
  return { x, y, inner, down, reach, top: y - above };
}

/** The direction of a medallion from the tile, when all of them stand evenly around it. */
export function ringAngleOf(index: number, count: number): number {
  return ((index - (count - 1) / 2) * 2 * Math.PI) / count;
}

/** Puts a medallion in its place, `distance` pixels from the middle and `angle` radians to the right of straight up. */
export function placeAt(
  { style }: HTMLElement,
  angle: number,
  distance: number,
  down: boolean,
): void {
  style.left = `${Math.sin(angle) * distance}px`;
  style.top = `${Math.cos(angle) * distance * (down ? 1 : -1)}px`;
}

/**
 * Puts a description next to the fan, on the side of the medallion it is about, or on the other one if it does not fit
 * there.
 */
export function placeBeside(details: HTMLElement, fan: Fan, about: HTMLElement | undefined): void {
  const { offsetWidth, offsetHeight, style } = details;
  const { x, y, reach, top } = fan;
  const most = window.innerWidth - offsetWidth - GAP;
  const [left, right] = [x - reach - GAP - offsetWidth, x + reach + GAP];
  const isLeft = about !== undefined && Number.parseFloat(about.style.left) < -1;
  const toLeft = isLeft ? left >= GAP : right > most;
  const beside = clamp(toLeft ? left : right, GAP, most);
  const highest = barBottom() + GAP;
  const lowest = Math.max(highest, window.innerHeight - offsetHeight - GAP);
  style.left = `${Math.round(beside - x)}px`;
  style.top = `${Math.round(clamp(top, highest, lowest) - y)}px`;
}

/** Where the bar at the top of the window ends. */
function barBottom(): number {
  return document.querySelector('#stats')?.getBoundingClientRect().bottom ?? 0;
}
