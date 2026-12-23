import { jungleTheme } from './jungle/theme';
import type { Theme } from './look';
import { plainTheme } from './plain';

export { plainTheme };

const themes: ReadonlyMap<string, Theme> = new Map([['jungle', jungleTheme]]);

export function themeLook(id: string): Theme {
  return themes.get(id) ?? plainTheme;
}
