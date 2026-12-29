/** A star cut like the low-poly models: ten facets, each a little lighter or darker than the next. */
export function star(on: boolean): string {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2;
    const out = i % 2 ? 22 : 42;
    return [50 + Math.cos(angle) * out, 52 + Math.sin(angle) * out].map((n) => n.toFixed(1));
  });
  const points = rim.map((p) => p.join()).join(' ');
  const shades = on
    ? [
        '#ffe98a',
        '#ffb71f',
        '#f59d12',
        '#ffc22e',
        '#e88a0c',
        '#ffb71f',
        '#f7a516',
        '#ffd650',
        '#ffc22e',
        '#fff0a8',
      ]
    : [
        '#5b625c',
        '#474d49',
        '#434945',
        '#4c524e',
        '#3c423e',
        '#474d49',
        '#434945',
        '#535a55',
        '#4c524e',
        '#626a64',
      ];
  const facets = rim
    .map(
      (p, i) =>
        `<path d="M50 52L${p.join(' ')}L${rim[(i + 1) % 10]?.join(' ')}z" fill="${shades[i]}"/>`,
    )
    .join('');
  return `<svg class="star ${on ? 'on' : 'off'}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${points}" fill="#3a281c" stroke="#3a281c" stroke-width="14" stroke-linejoin="round"/>${facets}</svg>`;
}

export const stars = (earned: number): string => [1, 2, 3].map((n) => star(n <= earned)).join('');
