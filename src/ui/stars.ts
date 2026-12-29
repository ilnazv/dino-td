import { livesFor, MOST_STARS, type StarCount, starsFor } from '../sim/stars';
import type { LevelDef } from '../sim/types';

const SVG = 'http://www.w3.org/2000/svg';
/** The facets of a star from the top point on, clockwise, as if cut from gold or from stone. */
const GOLD =
  '#ffe98a #ffb71f #f59d12 #ffc22e #e88a0c #ffb71f #f7a516 #ffd650 #ffc22e #fff0a8'.split(' ');
const STONE =
  '#5b625c #474d49 #434945 #4c524e #3c423e #474d49 #434945 #535a55 #4c524e #626a64'.split(' ');
const EDGE = '#3a281c';
/** Points and dents around the middle, in a square of 100 by 100. */
const rim = GOLD.map((_, i) => {
  const angle = (i / GOLD.length) * 2 * Math.PI - Math.PI / 2;
  const out = i % 2 ? 22 : 42;
  return `${(50 + Math.cos(angle) * out).toFixed(1)} ${(52 + Math.sin(angle) * out).toFixed(1)}`;
});

function createPath(d: string, fill: string): SVGPathElement {
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', fill);
  return path;
}

/** Only a picture: whatever it stands in needs a name of its own. */
export function createStar(earned: boolean): SVGSVGElement {
  const star = document.createElementNS(SVG, 'svg');
  star.setAttribute('viewBox', '0 0 100 100');
  star.setAttribute('aria-hidden', 'true');
  star.classList.add('star');
  star.classList.toggle('earned', earned);
  const edge = createPath(`M${rim.join('L')}z`, EDGE);
  edge.setAttribute('stroke', EDGE);
  edge.setAttribute('stroke-width', '14');
  edge.setAttribute('stroke-linejoin', 'round');
  const facets = (earned ? GOLD : STONE).map((color, i) =>
    createPath(`M50 52L${rim[i]}L${rim[(i + 1) % rim.length]}z`, color),
  );
  star.append(edge, ...facets);
  return star;
}

/** Gold stars for those that were earned, and stone ones for the rest. */
export const createStars = (earned: number): SVGSVGElement[] =>
  Array.from({ length: MOST_STARS }, (_, i) => createStar(i < earned));

const count = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** Says why a win gave its stars, and what gives more. `best` is the best result before it, or null for a first win. */
export function reasonFor(level: LevelDef, lives: number, best: StarCount | null): string {
  const stars = starsFor(level, lives);
  const lost = level.startingLives - lives;
  const parts = [lost === 0 ? 'No life lost.' : `${count(lost, 'life', 'lives')} lost.`];
  if (stars === 2) parts.push('Lose none for 3 stars.');
  if (stars === 1) parts.push(`Keep ${livesFor(2, level)} or more for 2 stars.`);
  if (best !== null && best > stars) parts.push(`Your best is still ${best} stars.`);
  return parts.join(' ');
}
