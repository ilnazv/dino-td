import {
  ashlandsTheme,
  blackSnowTheme,
  burntPinesTheme,
  cratersEdgeTheme,
  emberNightTheme,
  glassRoadTheme,
  smokingFieldTheme,
} from './ashlands/theme';
import { frostTheme, goldenEdgeTheme, highlandsTheme, snowEdgeTheme } from './highlands/theme';
import { craterRimTheme, hollowTheme } from './hollow/theme';
import { forestEdgeTheme, jungleTheme, riverTheme } from './jungle/theme';
import type { Theme } from './look';
import { greySnowTheme, passTheme, snowLineTheme } from './pass/theme';
import { plainTheme } from './plain';

export { plainTheme };

const themes: ReadonlyMap<string, Theme> = new Map([
  ['jungle', jungleTheme],
  ['river', riverTheme],
  ['forest-edge', forestEdgeTheme],
  ['highlands', highlandsTheme],
  ['golden-edge', goldenEdgeTheme],
  ['snow-edge', snowEdgeTheme],
  ['frost', frostTheme],
  ['pass', passTheme],
  ['snow-line', snowLineTheme],
  ['grey-snow', greySnowTheme],
  ['ashlands', ashlandsTheme],
  ['black-snow', blackSnowTheme],
  ['burnt-pines', burntPinesTheme],
  ['smoking-field', smokingFieldTheme],
  ['glass-road', glassRoadTheme],
  ['ember-night', emberNightTheme],
  ['craters-edge', cratersEdgeTheme],
  ['hollow', hollowTheme],
  ['crater-rim', craterRimTheme],
]);

export function themeLook(id: string): Theme {
  return themes.get(id) ?? plainTheme;
}
