import { ashlandsTheme } from './ashlands/theme';
import { goldenEdgeTheme, highlandsTheme } from './highlands/theme';
import { craterRimTheme, hollowTheme } from './hollow/theme';
import { forestEdgeTheme, jungleTheme, riverTheme } from './jungle/theme';
import type { Theme } from './look';
import { passTheme } from './pass/theme';
import { plainTheme } from './plain';

export { plainTheme };

const themes: ReadonlyMap<string, Theme> = new Map([
  ['jungle', jungleTheme],
  ['river', riverTheme],
  ['forest-edge', forestEdgeTheme],
  ['highlands', highlandsTheme],
  ['golden-edge', goldenEdgeTheme],
  ['pass', passTheme],
  ['ashlands', ashlandsTheme],
  ['hollow', hollowTheme],
  ['crater-rim', craterRimTheme],
]);

export function themeLook(id: string): Theme {
  return themes.get(id) ?? plainTheme;
}
