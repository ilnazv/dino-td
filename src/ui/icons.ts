/** The icons of the interface, drawn in a square of 24 by 24. Holes are cut where shapes overlap. */
const shapes = {
  nextWave: 'M3 5l7.5 7L3 19zM10.5 5l7.5 7-7.5 7zM18 5h3v14h-3z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  resume: 'M7 4l13 8-13 8z',
  restart: 'M12 5V1L6.5 6.5 12 12V8a5.5 5.5 0 1 1-5.5 5.500h-3A8.5 8.5 0 1 0 12 5z',
  home: 'M12 3L1.5 12.500H5V21h5v-6h4v6h5v-8.500h3.500z',
  soundOn:
    'M3 9v6h4l6 5V4L7 9zM15 8.500v7a4 4 0 0 0 0-7zM15 4.500v2a6 6 0 0 1 0 11v2a8 8 0 0 0 0-15z',
  soundOff:
    'M3 9v6h4l6 5V4L7 9zM15.5 10L17 8.500l2 2 2-2 1.5 1.5-2 2 2 2-1.5 1.5-2-2-2 2-1.5-1.5 2-2z',
  film: 'M3 5h18v14H3zM5 7v2h2V7zM5 11v2h2v-2zM5 15v2h2v-2zM17 7v2h2V7zM17 11v2h2v-2zM17 15v2h2v-2zM9.500 8.500v7l5.500-3.500z',
  money: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6.500l5.5 5.5-5.5 5.500L6.5 12z',
  wave: 'M5 2h2v20H5zM8 3h12l-3.500 4.500L20 12H8z',
  health: 'M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.5-10 13z',
  speed: 'M14 2L5 13.500h6L9.5 22 19 10h-6.500z',
  armor: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  axe: 'M9.500 2h3v20h-3zM13.500 5c2.500 0 4.500-1 6.500-3 2.500 4 2.500 9 0 13-2-2-4-3-6.500-3zM8.500 5.500v6H6v-6z',
  locked:
    'M5 10h2V7a5 5 0 0 1 10 0v3h2v11H5zM9.500 10h5V7a2.500 2.500 0 0 0-5 0zM11 13.500v4h2v-4z',
  livesLost:
    'M12 2a9 9 0 0 0-9 9c0 3 1.5 5 3.5 6.500V21h11v-3.500C19.5 16 21 14 21 11a9 9 0 0 0-9-9zM8.5 9a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400zM15.5 9a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400z',
} as const;

export type Icon = keyof typeof shapes;

const SVG = 'http://www.w3.org/2000/svg';

/** Only a picture: whatever it stands in needs a name of its own. */
export function createIcon(icon: Icon): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  svg.dataset.icon = icon;
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', shapes[icon]);
  path.setAttribute('fill-rule', 'evenodd');
  svg.append(path);
  return svg;
}

/** Addresses of pictures of the level's towers and dinos, by id. */
export interface Pictures {
  readonly towers: ReadonlyMap<string, string>;
  readonly dinos: ReadonlyMap<string, string>;
}

/** Shows the picture at this address, or the name of what it shows if there is none. */
export function createPicture(address: string | undefined, name: string): HTMLElement {
  if (!address) {
    const text = document.createElement('span');
    text.textContent = name;
    return text;
  }
  const picture = document.createElement('img');
  picture.className = 'picture';
  picture.src = address;
  picture.alt = name;
  return picture;
}
