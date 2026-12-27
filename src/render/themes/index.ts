import { forestEdgeTheme, jungleTheme, riverTheme } from './jungle/theme';
import type { Theme } from './look';
import { plainTheme } from './plain';

export { plainTheme };

const themes: ReadonlyMap<string, Theme> = new Map([
  ['jungle', jungleTheme],
  ['river', riverTheme],
  ['forest-edge', forestEdgeTheme],
]);

export function themeLook(id: string): Theme {
  return themes.get(id) ?? plainTheme;
}
