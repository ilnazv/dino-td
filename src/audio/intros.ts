import { renderAshEffects, renderAshMusic } from './ashIntro';
import { renderHighlandsEffects, renderHighlandsMusic } from './highlandsIntro';
import { renderHollowEffects, renderHollowMusic } from './hollowIntro';
import { renderIntroEffects } from './introEffects';
import { renderIntroMusic } from './introMusic';
import { renderPassEffects, renderPassMusic } from './passIntro';
import { renderRiverEffects, renderRiverMusic } from './riverIntro';
import type { Stereo } from './studio/studio';
import type { Tune } from './tune';

/** The two halves of an intro's sound, each with a volume of its own. */
export interface IntroSound {
  /** `ride` is the tune of the ride home, with which the jungle's begins. */
  readonly music: (ride: Tune) => Stereo;
  readonly effects: () => Stereo;
}

/** The sound of the intro of each world, by the world's id. */
export const introSounds: Readonly<Record<string, IntroSound>> = {
  jungle: { music: renderIntroMusic, effects: renderIntroEffects },
  'great-river': { music: renderRiverMusic, effects: renderRiverEffects },
  'red-highlands': { music: renderHighlandsMusic, effects: renderHighlandsEffects },
  'frozen-pass': { music: renderPassMusic, effects: renderPassEffects },
  ashlands: { music: renderAshMusic, effects: renderAshEffects },
  hollow: { music: renderHollowMusic, effects: renderHollowEffects },
};
